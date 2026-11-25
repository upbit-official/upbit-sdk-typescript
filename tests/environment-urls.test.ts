import Upbit, { UpbitError } from '../src';
import type { ClientOptions } from '../src';
import { WsPublicWS } from '../src/resources/ws-public/ws';
import { WsPrivateWS } from '../src/resources/ws-private/ws';

interface MockSocket {
  url: string;
  sent: string[];
  readyState: number;
  open(): void;
  close(code?: number): void;
  emit(event: string, ...args: unknown[]): boolean;
}
const mockSockets: MockSocket[] = [];
jest.mock('ws', () => {
  const { EventEmitter } = jest.requireActual<typeof import('node:events')>('node:events');
  return {
    WebSocket: class extends EventEmitter {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSING = 2;
      static CLOSED = 3;
      readyState = 0;
      sent: string[] = [];
      url: string;
      constructor(url: URL) {
        super();
        this.url = String(url);
        mockSockets.push(this);
      }
      send(data: string) {
        this.sent.push(data);
      }
      open() {
        this.readyState = 1;
        this.emit('open');
      }
      close(code = 1000) {
        this.readyState = 3;
        this.emit('close', code, Buffer.from(''));
      }
    },
  };
});

const idURL = 'https://api.upbit.co.id';
const customURL = 'https://custom.example';
const environment = process.env;
beforeEach(() => {
  process.env = { ...environment };
  delete process.env['UPBIT_BASE_URL'];
  mockSockets.length = 0;
});
afterEach(() => {
  process.env = environment;
  jest.useRealTimers();
});

test.each<[ClientOptions, string | undefined, string]>([
  [{}, undefined, 'https://api.upbit.com'],
  [{ environment: 'kr' }, undefined, 'https://api.upbit.com'],
  [{ environment: 'sg' }, undefined, 'https://sg-api.upbit.com'],
  [{ environment: 'id' }, undefined, idURL],
  [{ environment: 'th' }, undefined, 'https://th-api.upbit.com'],
  [{ baseURL: customURL }, idURL, customURL],
  [{}, customURL, customURL],
  [{ environment: 'id', baseURL: null }, customURL, idURL],
  [{ baseURL: idURL }, undefined, idURL],
  [{ baseURL: 'https://id-api.upbit.com' }, undefined, 'https://id-api.upbit.com'],
])('REST options %j and env %s select %s for requests and copies', async (options, env, expected) => {
  if (env) process.env['UPBIT_BASE_URL'] = env;
  const urls: string[] = [];
  const fetch: typeof globalThis.fetch = async (input) => {
    const url = String(input);
    expect(url).toBe(expected + '/v1/market/all');
    urls.push(url);
    return new Response('[]', { headers: { 'content-type': 'application/json' } });
  };
  const client = new Upbit({ ...options, fetch });
  await client.tradingPairs.list();
  await client.withOptions({}).tradingPairs.list();
  expect(urls).toHaveLength(2);
});

test('country selection preserves explicit URL and env conflicts', () => {
  expect(() => new Upbit({ environment: 'id', baseURL: customURL })).toThrow(UpbitError);
  process.env['UPBIT_BASE_URL'] = customURL;
  expect(() => new Upbit({ environment: 'id' })).toThrow('Ambiguous URL');
  expect(new Upbit({ environment: 'id', baseURL: null }).baseURL).toBe(idURL);
});

test('withOptions country changes select the corresponding default', () => {
  const client = new Upbit({ environment: 'id' });
  expect(client.withOptions({ environment: 'sg' }).baseURL).toBe('https://sg-api.upbit.com');
  process.env['UPBIT_BASE_URL'] = customURL;
  expect(() => client.withOptions({ environment: 'sg' })).toThrow('Ambiguous URL');
});

test('relative pagination sends subsequent requests to the ID host', async () => {
  const urls: URL[] = [];
  const fetch: typeof globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    expect(url.origin).toBe(idURL);
    expect(url.pathname).toBe('/v1/orders/open');
    urls.push(url);
    return new Response(urls.length === 1 ? '[{"uuid":"order-1"}]' : '[]', {
      headers: { 'content-type': 'application/json' },
    });
  };
  const client = new Upbit({ environment: 'id', accessKey: 'key', secretKey: 'x'.repeat(32), fetch });
  const orders = [];
  for await (const order of client.orders.listOpen({ page: 1, limit: 1 })) orders.push(order.uuid);
  expect(orders).toEqual(['order-1']);
  expect(urls.map((url) => url.searchParams.get('page'))).toEqual(['1', '2']);
});

describe.each(['public', 'private'] as const)('%s WS resource', (endpoint) => {
  test.each<[ClientOptions, string | undefined, string]>([
    [{ environment: 'kr' }, undefined, 'api.upbit.com'],
    [{ environment: 'sg' }, undefined, 'sg-api.upbit.com'],
    [{ environment: 'id' }, undefined, 'api.upbit.co.id'],
    [{ environment: 'th' }, undefined, 'th-api.upbit.com'],
    [{ baseURL: idURL }, undefined, 'api.upbit.co.id'],
    [{ baseURL: 'https://id-api.upbit.com' }, undefined, 'id-api.upbit.com'],
    [{ baseURL: customURL }, idURL, 'custom.example'],
    [{}, customURL, 'custom.example'],
  ])('options %j and env %s connect to %s after copying', (options, env, host) => {
    if (env) process.env['UPBIT_BASE_URL'] = env;
    const client = new Upbit({ ...options, accessKey: 'key', secretKey: 'x'.repeat(32) }).withOptions({});
    const connection =
      endpoint === 'public' ?
        new WsPublicWS(client, undefined, { reconnect: null })
      : new WsPrivateWS(client, undefined, { reconnect: null });
    expect(mockSockets[0]!.url).toBe(
      `wss://${host}/websocket/v1` + (endpoint === 'private' ? '/private' : ''),
    );
    connection.close();
  });
});

test.each(['public', 'private'] as const)(
  '%s WS stream reconnects and resubscribes to ID',
  async (endpoint) => {
    jest.useFakeTimers();
    const client = new Upbit({ environment: 'id', accessKey: 'key', secretKey: 'x'.repeat(32) }).withOptions(
      {},
    );
    const manager =
      endpoint === 'public' ?
        client.wsStream.ticker(['IDR-BTC'], { retryDelayMs: 0 })
      : client.wsStream.myAsset({ retryDelayMs: 0 });
    const iterator = manager[Symbol.asyncIterator]();
    const pending = iterator.next();
    const first = mockSockets[0]!;
    first.open();
    await Promise.resolve();
    await Promise.resolve();
    first.close(1006);
    await jest.runAllTimersAsync();
    const second = mockSockets[1]!;
    second.open();
    await Promise.resolve();
    second.emit('message', Buffer.from('{"sequence":1}'));
    await pending;
    expect(mockSockets.map((socket) => socket.url)).toEqual([
      'wss://api.upbit.co.id/websocket/v1' + (endpoint === 'private' ? '/private' : ''),
      'wss://api.upbit.co.id/websocket/v1' + (endpoint === 'private' ? '/private' : ''),
    ]);
    // The wrapper assigns a fresh ticket while preserving the subscriptions.
    expect(JSON.parse(second.sent[0]!).slice(1)).toEqual(JSON.parse(first.sent[0]!).slice(1));
    manager.close();
    await iterator.return(undefined);
    expect(jest.getTimerCount()).toBe(0);
  },
);
