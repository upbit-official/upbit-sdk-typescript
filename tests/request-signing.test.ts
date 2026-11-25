import { createHash, createHmac } from 'node:crypto';
import Upbit from '../src';

const accessKey = 'test-access-key-0123456789abcdef';
const secretKey = 'test-secret-key-0123456789abcdef';

interface JWTPayload {
  access_key: string;
  nonce: string;
  query_hash?: string;
  query_hash_alg?: string;
}

function signedPayload(headers: Headers): JWTPayload {
  const [scheme, token] = headers.get('authorization')!.split(' ');
  expect(scheme).toBe('Bearer');
  const [header, payload, signature] = token!.split('.');
  expect(signature).toBe(createHmac('sha256', secretKey).update(`${header}.${payload}`).digest('base64url'));
  const decoded: JWTPayload = JSON.parse(Buffer.from(payload!, 'base64url').toString());
  expect(decoded.access_key).toBe(accessKey);
  return decoded;
}

function assertQuerySignature(url: URL, headers: Headers) {
  const payload = signedPayload(headers);
  const query = decodeURIComponent(url.search.slice(1));
  expect(query).not.toBe('');
  expect(payload.query_hash).toBe(createHash('sha512').update(query).digest('hex'));
  expect(payload.query_hash_alg).toBe('SHA512');
  return payload;
}

test.each<{
  path: string;
  defaultQuery: Record<string, string | undefined>;
  query: Record<string, unknown>;
  expectedQuery: string;
}>([
  {
    path: '/v1/orders/open',
    defaultQuery: {},
    query: { state: 'wait' },
    expectedQuery: 'state=wait',
  },
  {
    path: '/v1/orders/open',
    defaultQuery: { state: 'wait' },
    query: {},
    expectedQuery: 'state=wait',
  },
  {
    path: '/v1/orders/open',
    defaultQuery: { state: 'watch', limit: '2' },
    query: { state: 'wait', page: 1 },
    expectedQuery: 'state=wait&limit=2&page=1',
  },
  {
    path: '/v1/orders/open',
    defaultQuery: { state: 'watch', limit: '2' },
    query: { state: undefined, page: 1 },
    expectedQuery: 'limit=2&page=1',
  },
  {
    path: '/v1/orders/open?market=KRW-ETH',
    defaultQuery: { market: 'KRW-BTC', note: '한 글+&%' },
    query: { uuids: ['first', 'second'] },
    expectedQuery: 'market=KRW-BTC&note=%ED%95%9C%20%EA%B8%80%2B%26%25&uuids%5B%5D=first&uuids%5B%5D=second',
  },
])('signs the sent URL: $expectedQuery', async ({ path, defaultQuery, query, expectedQuery }) => {
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    expect(url.search.slice(1)).toBe(expectedQuery);
    assertQuerySignature(url, new Headers(init?.headers));
    return new Response('[]', { headers: { 'content-type': 'application/json' } });
  };
  const client = new Upbit({ accessKey, secretKey, defaultQuery, fetch, maxRetries: 0 }).withOptions({});
  await client.get(path, { query });
});

test('copies, pagination and retries sign every sent query with a fresh nonce', async () => {
  const urls: URL[] = [];
  const payloads: JWTPayload[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    urls.push(url);
    payloads.push(assertQuerySignature(url, new Headers(init?.headers)));
    expect(url.searchParams.get('state')).toBe('wait');
    expect(url.searchParams.get('market')).toBe('KRW-BTC');
    expect(url.searchParams.has('discarded')).toBe(false);
    return new Response(
      urls.length === 1 ? '{}'
      : urls.length === 2 ? '[{"uuid":"order-1"}]'
      : '[]',
      {
        status: urls.length === 1 ? 500 : 200,
        headers: { 'content-type': 'application/json', 'retry-after-ms': '1' },
      },
    );
  };
  const client = new Upbit({
    accessKey,
    secretKey,
    defaultQuery: { discarded: 'value' },
    fetch,
    maxRetries: 1,
  }).withOptions({ defaultQuery: { state: 'wait', market: 'KRW-BTC' } });
  const page = await client.orders.listOpen({ page: 1, limit: 1 });
  const orders = [];
  for await (const order of page) orders.push(order.uuid);
  expect(orders).toEqual(['order-1']);
  expect(urls.map((url) => url.searchParams.get('page'))).toEqual(['1', '1', '2']);
  expect(payloads[0]!.query_hash).toBe(payloads[1]!.query_hash);
  expect(payloads[1]!.query_hash).not.toBe(payloads[2]!.query_hash);
  expect(new Set(payloads.map((payload) => payload.nonce)).size).toBe(3);
});

test.each([undefined, { market: 'KRW-BTC', side: 'bid' }])(
  'an empty final query preserves body signing: %j',
  async (body) => {
    const fetch: typeof globalThis.fetch = async (input, init) => {
      expect(new URL(String(input)).search).toBe('');
      const payload = signedPayload(new Headers(init?.headers));
      if (body) {
        expect(JSON.parse(init!.body as string)).toEqual(body);
        expect(payload.query_hash).toBe(createHash('sha512').update('market=KRW-BTC&side=bid').digest('hex'));
      } else {
        expect(payload.query_hash).toBeUndefined();
      }
      return new Response('{}', { headers: { 'content-type': 'application/json' } });
    };
    const client = new Upbit({ accessKey, secretKey, defaultQuery: { state: 'wait' }, fetch, maxRetries: 0 });
    await client.post('/v1/orders', { query: { state: undefined }, body });
    await client.withOptions({ defaultQuery: {} }).post('/v1/orders', { body });
  },
);

test('query signing takes priority over the body and public requests remain unsigned', async () => {
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    expect(url.searchParams.get('state')).toBe('wait');
    if (init?.method === 'POST') {
      expect(JSON.parse(init.body as string)).toEqual({ market: 'KRW-BTC' });
      assertQuerySignature(url, new Headers(init.headers));
    } else {
      expect(new Headers(init?.headers).has('authorization')).toBe(false);
    }
    return new Response('[]', { headers: { 'content-type': 'application/json' } });
  };
  const client = new Upbit({ accessKey, secretKey, defaultQuery: { state: 'wait' }, fetch, maxRetries: 0 });
  await client.post('/v1/orders', { body: { market: 'KRW-BTC' } });
  await client.tradingPairs.list();
});
