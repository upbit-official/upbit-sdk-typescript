import { WsPublicWS, createWsPublicStream } from '../../src/resources/ws-public/ws';
import { WsPrivateWS, createWsPrivateStream } from '../../src/resources/ws-private/ws';
import { WsInfoWS, createWsInfoStream } from '../../src/resources/ws-info/ws';
import Upbit, { WsEndpoint, WsStreamManager } from '../../src';
import type { SimpleInfoServerEvent, SimpleAnnouncement, SimpleOrderbook, SimpleMyAsset } from '../../src';
import { parseWebSocketMessage } from '../../src/internal/ws-parser';
import type { StreamCompatHooks } from '../../src/internal/ws-stream-compat';

interface MockSocket {
  readyState: number;
  sent: string[];
  url: string;
  failSend: boolean;
  emit(event: string, ...args: unknown[]): boolean;
  open(): void;
  close(code?: number, reason?: string): void;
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
      failSend = false;
      url: string;
      constructor(url: URL) {
        super();
        this.url = String(url);
        mockSockets.push(this);
      }
      send(data: string): void {
        if (this.failSend) throw new Error('send failed');
        this.sent.push(data);
      }
      ping(): void {}
      open(): void {
        this.readyState = 1;
        this.emit('open');
      }
      close(code = 1000, reason = ''): void {
        this.readyState = 3;
        this.emit('close', code, Buffer.from(reason));
      }
    },
  };
});

const client = () => new Upbit({ accessKey: 'access', secretKey: 'secret' });
const settle = async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};
beforeEach(() => {
  mockSockets.length = 0;
});
afterEach(() => {
  jest.useRealTimers();
});

test.each([
  ['public', createWsPublicStream],
  ['private', createWsPrivateStream],
  ['info', createWsInfoStream],
] as const)('%s factory accepts two arguments and uses the default heartbeat', (_endpoint, create) => {
  jest.useFakeTimers();
  const hooks: StreamCompatHooks = {
    maxRetries: 0,
    retryDelayMs: 0,
    beforeConnect: jest.fn(),
    afterOpen: jest.fn(),
    projectFrame: () => undefined,
    onPhysicalClose: jest.fn(),
    onTransportError: jest.fn(),
  };
  const connection = create(client(), hooks);
  const socket = mockSockets[0]!;
  const ping = jest.spyOn(connection.socket, 'ping');
  socket.open();
  expect(hooks.afterOpen).toHaveBeenCalledTimes(1);
  jest.advanceTimersByTime(20_000);
  expect(ping).toHaveBeenCalledTimes(1);
  connection.close();
  expect(jest.getTimerCount()).toBe(0);
});

const infoDefault =
  '{"type":"indicator_signal","indicator":"bollinger_bands","timestamp":123,"params":{"period":20,"multiplier":2.500},"event_params":{},"value":{"bb_upper":0.123456789012345678901,"bb_middle":1.20e+3,"bb_lower":0.0000}}';
const infoSimple =
  '{"ty":"indicator_signal","ind":"rsi","tms":123,"p":{"p":14},"ep":{"th":20},"v":{"rsi":19.500}}';

test.each(['public', 'private', 'info'] as const)(
  '%s resource delivers API errors without closing',
  async (endpoint) => {
    const c = client();
    const connection =
      endpoint === 'public' ? new WsPublicWS(c)
      : endpoint === 'private' ? new WsPrivateWS(c)
      : new WsInfoWS(c);
    const socket = mockSockets[0]!;
    socket.open();
    const iterator = connection.stream();
    await iterator.next(); // open
    const received: unknown[] = [];
    (connection as { on(event: 'event', callback: (event: unknown) => void): unknown }).on('event', (event) =>
      received.push(event),
    );
    (connection as { on(event: 'error', callback: () => void): unknown }).on('error', () => {
      throw new Error('API frame must not emit SDK error');
    });
    const error = { error: { name: 'INVALID_PARAM', message: 'bad' } };
    socket.emit('message', Buffer.from(JSON.stringify(error)));
    expect(received).toEqual([error]);
    expect(await iterator.next()).toMatchObject({ value: { type: 'message', message: error } });
    expect(socket.readyState).toBe(1);
    await iterator.return?.();
    connection.close();
  },
);

test.each(['public', 'private'] as const)(
  '%s resource preserves order, precision, untyped objects and error:null',
  (endpoint) => {
    const c = client();
    const connection = endpoint === 'public' ? new WsPublicWS(c) : new WsPrivateWS(c);
    const socket = mockSockets[0]!;
    const order: string[] = [];
    const events: unknown[] = [];
    (connection as { on(event: 'event', callback: (event: unknown) => void): unknown }).on(
      'event',
      (event) => {
        events.push(event);
        order.push('event');
      },
    );
    if ('trade' === (endpoint === 'public' ? 'trade' : ''))
      (connection as WsPublicWS).on('trade', () => order.push('typed'));
    else (connection as WsPrivateWS).on('myOrder', () => order.push('typed'));
    const type = endpoint === 'public' ? 'trade' : 'myOrder';
    socket.emit(
      'message',
      Buffer.from(
        `[{"status":"UP"},null,[{"type":"${type}"}],{"type":"${type}","price":0.123456789012345678901,"timestamp":123,"error":null}]`,
      ),
    );
    expect(order).toEqual(['event']);
    expect(events).toEqual([
      [
        { status: 'UP' },
        null,
        [{ type }],
        { type, price: '0.123456789012345678901', timestamp: 123, error: null },
      ],
    ]);
    (connection as { on(event: 'event', callback: (event: unknown) => void): unknown }).on('event', () => {
      throw new Error('listener failed');
    });
    expect(() => socket.emit('message', Buffer.from('{"status":"UP"}'))).toThrow('listener failed');
    connection.close();
  },
);

test('info resource preserves decimal tokens and nested integer parameters in both formats', () => {
  const connection = new WsInfoWS(client());
  const events: unknown[] = [];
  (connection as { on(event: 'event', callback: (event: unknown) => void): unknown }).on('event', (event) =>
    events.push(event),
  );
  mockSockets[0]!.emit('message', Buffer.from(`[${infoDefault},${infoSimple}]`));
  expect(events).toMatchObject([
    [
      {
        params: { period: 20, multiplier: 2.5 },
        timestamp: 123,
        value: { bb_upper: '0.123456789012345678901', bb_middle: '1.20e+3', bb_lower: '0.0000' },
      },
      { p: { p: 14 }, ep: { th: 20 }, tms: 123, v: { rsi: '19.500' } },
    ],
  ]);
  mockSockets[0]!.emit(
    'message',
    Buffer.from(`[{"method":"LIST_SUBSCRIPTIONS","result":[],"ticket":"t"},${infoSimple}]`),
  );
  expect(events).toHaveLength(2);
  connection.close();
});

test('info queue keeps FIFO through connecting, send failure, reconnect, and permanent close', async () => {
  jest.useFakeTimers();
  const connection = new WsInfoWS(
    client(),
    { region: 'sg', page: 2 },
    {
      reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1 },
    },
  );
  const first = mockSockets[0]!;
  connection.on('error', () => {});
  connection.send([{ ticket: 'a' }]);
  connection.send([{ ticket: 'b' }]);
  first.failSend = true;
  first.open();
  expect(first.sent).toEqual([]);
  const iterator = connection.stream();
  await iterator.next();
  first.close(1012);
  connection.send([{ ticket: 'c' }]);
  await jest.advanceTimersByTimeAsync(5);
  const second = mockSockets[1]!;
  expect(Object.fromEntries(new URL(second.url).searchParams)).toEqual({ region: 'sg', page: '2' });
  second.open();
  await settle();
  expect(second.sent.map((text) => JSON.parse(text)[0].ticket)).toEqual(['a', 'b', 'c']);
  connection.close();
  const lifecycle: unknown[] = [];
  for await (const event of iterator) lifecycle.push(event);
  expect(lifecycle).toContainEqual({ type: 'close', code: 1000, reason: 'OK' });
  expect(lifecycle.some((event) => (event as { type: string }).type === 'reconnected')).toBe(true);
});

async function openStream(
  endpoint: WsEndpoint,
  format: 'DEFAULT' | 'SIMPLE' | 'JSON_LIST' | 'SIMPLE_LIST' = 'DEFAULT',
) {
  const manager = new WsStreamManager(client(), [], endpoint, { format, maxRetries: 0 });
  const iterator = manager[Symbol.asyncIterator]();
  const first = iterator.next();
  await settle();
  const socket = mockSockets.at(-1)!;
  socket.open();
  await settle();
  return { manager, iterator, socket, first };
}
function respond(socket: MockSocket, extra: unknown[] = [], simple = false, ticket?: string) {
  const id = ticket ?? JSON.parse(socket.sent.at(-1)!)[0].ticket;
  const control =
    simple ?
      { mthd: 'LIST_SUBSCRIPTIONS', rslt: [{ ty: 'indicator' }], tckt: id }
    : { method: 'LIST_SUBSCRIPTIONS', result: [{ type: 'ticker' }], ticket: id };
  socket.emit('message', Buffer.from(JSON.stringify(extra.length ? [control, ...extra] : control)));
  return control;
}

test.each(Object.values(WsEndpoint))(
  '%s stream returns API errors and keeps the connection open',
  async (endpoint) => {
    const { manager, socket, first, iterator } = await openStream(endpoint);
    const error = { error: { name: 'WRONG_FORMAT', message: 'bad' } };
    socket.emit('message', Buffer.from(JSON.stringify(error)));
    expect(await first).toEqual({ value: error, done: false });
    expect(socket.readyState).toBe(1);
    manager.close();
    await iterator.return(undefined);
  },
);

for (const endpoint of Object.values(WsEndpoint)) {
  test.each(['DEFAULT', 'SIMPLE', 'JSON_LIST', 'SIMPLE_LIST'] as const)(
    `${endpoint} query %s keeps intermediate and mixed messages`,
    async (format) => {
      const { manager, socket, first, iterator } = await openStream(endpoint, format);
      const simple = format.includes('SIMPLE');
      const event =
        endpoint === WsEndpoint.Info ?
          { type: 'indicator', indicator: 'rsi', params: { period: 14 }, value: { rsi: '55' } }
        : { type: 'trade', trade_price: '55' };
      const pending = manager.listSubscriptions();
      await expect(manager.listSubscriptions()).rejects.toThrow('already pending');
      socket.emit('message', Buffer.from(JSON.stringify(event)));
      expect(await first).toEqual({ value: event, done: false });
      const next = iterator.next();
      const response = respond(socket, [event], simple);
      expect(await pending).toEqual(response);
      expect(await next).toEqual({ value: [event], done: false });
      manager.close();
      await iterator.return(undefined);
    },
  );
}

test.each(Object.values(WsEndpoint))(
  '%s query cleans send failure, timeout, late response, socket error, iterator return and close',
  async (endpoint) => {
    jest.useFakeTimers();
    const managerBeforeOpen = new WsStreamManager(client(), [], endpoint);
    await expect(managerBeforeOpen.listSubscriptions()).rejects.toThrow('not open');
    const { manager, socket, first, iterator } = await openStream(endpoint);
    socket.failSend = true;
    await expect(manager.listSubscriptions()).rejects.toThrow('send failed');
    socket.failSend = false;
    const timed = manager.listSubscriptions(10);
    const oldTicket = JSON.parse(socket.sent.at(-1)!)[0].ticket;
    const timeoutCheck = expect(timed).rejects.toThrow('timeout');
    await jest.advanceTimersByTimeAsync(10);
    await timeoutCheck;
    const pending = manager.listSubscriptions();
    let completed = false;
    void pending.then(() => {
      completed = true;
    });
    respond(socket, [], false, oldTicket);
    await settle();
    expect(completed).toBe(false);
    respond(socket);
    await pending;
    expect(jest.getTimerCount()).toBe(1);
    const errorPending = manager.listSubscriptions();
    const errorCheck = expect(errorPending).rejects.toThrow('socket failed');
    const firstCheck = expect(first).resolves.toMatchObject({ done: false });
    socket.emit('error', new Error('socket failed'));
    await errorCheck;
    await firstCheck;
    await iterator.return(undefined);
    expect(jest.getTimerCount()).toBe(0);

    const reopened = await openStream(endpoint);
    // Advance the generator to a yield, so return() can terminate it immediately.
    reopened.socket.emit('message', Buffer.from('{"error":{"name":"BAD","message":"bad"}}'));
    await reopened.first;
    const returnPending = reopened.manager.listSubscriptions();
    const returnCheck = expect(returnPending).rejects.toThrow('iterator ended');
    await reopened.iterator.return(undefined);
    await returnCheck;
    expect(jest.getTimerCount()).toBe(0);

    const closing = await openStream(endpoint);
    const closePending = closing.manager.listSubscriptions();
    const closeCheck = expect(closePending).rejects.toThrow('disconnected');
    closing.socket.close();
    await closeCheck;
    await closing.first;
    expect(jest.getTimerCount()).toBe(0);
  },
);

test('SIMPLE types preserve nullable and optional fields and narrow indicator variants', () => {
  const notice: SimpleAnnouncement = { ty: 'announcement', st: 'REALTIME', bd: null };
  const book: SimpleOrderbook = { ty: 'orderbook', obu: [{ ap: '1.00', bp: '0.99', as: '2', bs: '3' }] };
  const asset: SimpleMyAsset = { ty: 'myAsset', ast: [{ cu: 'KRW', b: '1', l: '0' }] };
  function rsi(event: SimpleInfoServerEvent): string {
    if (event.ty === 'indicator_signal' && event.ind === 'rsi' && event.tr === 'oversold') {
      const threshold: 20 | 30 = event.ep.th;
      return `${threshold}:${event.v.rsi}`;
    }
    return '';
  }
  expect(notice.bd).toBeNull();
  expect(book.obu?.[0]?.ap).toBe('1.00');
  expect(asset.ast?.[0]?.b).toBe('1');
  expect(
    rsi({
      ty: 'indicator_signal',
      ind: 'rsi',
      tr: 'oversold',
      ep: { th: 20 },
      p: { p: 14 },
      v: { rsi: '19.500' },
      cd: 'KRW-BTC',
      tf: '5m',
      cdttmu: '',
      tms: 1,
      st: 'REALTIME',
    }),
  ).toBe('20:19.500');
  expect(
    parseWebSocketMessage('{"method":"LIST_SUBSCRIPTIONS","result":[{}],"ticket":"t"}')?.controls,
  ).toEqual([]);
});

test.each(['public', 'private', 'info'] as const)(
  '%s malformed error reaches emitter and iterator, then valid messages resume',
  async (endpoint) => {
    const c = client();
    const ws =
      endpoint === 'public' ? new WsPublicWS(c)
      : endpoint === 'private' ? new WsPrivateWS(c)
      : new WsInfoWS(c);
    const socket = mockSockets[0]!;
    const errors: unknown[] = [];
    (ws as { on(event: 'error', listener: (error: unknown) => void): unknown }).on('error', (err) =>
      errors.push(err),
    );
    const iterator = ws.stream();
    await iterator.next();
    socket.emit('message', Buffer.from('{bad'));
    expect(errors).toHaveLength(1);
    expect(await iterator.next()).toMatchObject({ value: { type: 'error' } });
    socket.emit('message', Buffer.from('{"status":"UP"}'));
    expect(await iterator.next()).toMatchObject({ value: { type: 'message', message: { status: 'UP' } } });
    await iterator.return?.();
    ws.close();
  },
);

test.each(['public', 'private', 'info'] as const)(
  '%s direct connection preserves initial query parameters for reconnects',
  (endpoint) => {
    const c = client();
    const parameters = { region: 'sg', page: 2 };
    const ws =
      endpoint === 'public' ? new WsPublicWS(c, parameters)
      : endpoint === 'private' ? new WsPrivateWS(c, parameters)
      : new WsInfoWS(c, parameters);

    const initialURL = new URL(mockSockets[0]!.url);
    expect(Object.fromEntries(initialURL.searchParams)).toEqual({ region: 'sg', page: '2' });

    ws.close();
  },
);

test('info sends general objects through emitter and stream without unknown typed emits', async () => {
  const ws = new WsInfoWS(client());
  const socket = mockSockets[0]!;
  const iterator = ws.stream();
  await iterator.next();
  const received: unknown[] = [];
  ws.on('event', (event) => received.push(event));
  const objects = [{ status: 'UP' }, { type: 'future', extra: 'yes' }, { error: null }];
  socket.emit('message', Buffer.from(JSON.stringify([...objects, null, 1, []])));
  const frame = [...objects, null, 1, []];
  expect(received).toEqual([frame]);
  expect(await iterator.next()).toMatchObject({ value: { type: 'message', message: frame } });
  await iterator.return?.();
  ws.close();
});

test.each([false, true])('info wrapper sends general objects (list=%s)', async (list) => {
  const { manager, socket, first, iterator } = await openStream(WsEndpoint.Info);
  const object = { type: 'future', status: 'UP', error: null };
  socket.emit('message', Buffer.from(JSON.stringify(list ? [object, null, []] : object)));
  expect(await first).toEqual({ value: list ? [object, null, []] : object, done: false });
  manager.close();
  await iterator.return(undefined);
});

test.each(['2', '2.50', '2.5e0'])(
  'info multiplier %s is numeric in DEFAULT and SIMPLE while calculations preserve tokens',
  (token) => {
    const ws = new WsInfoWS(client());
    const received: any[] = [];
    ws.on('event', (event) => received.push(event));
    mockSockets[0]!.emit(
      'message',
      Buffer.from(`[{
    "type":"indicator", "indicator":"bollinger_bands", "params":{"multiplier":${token}}, "value":{"bb_upper":1.2300}
  },{"ty":"indicator_signal", "ind":"bollinger_bands", "p":{"m":${token}}, "v":{"bbu":1.2300}},
  {"type":"indicator_signal", "indicator":"volume", "event_params":{"multiplier":${token}}},
  {"ty":"indicator_signal", "ind":"volume", "ep":{"mul":${token}}}]`),
    );
    const events = received[0];
    expect(events[0].params.multiplier).toBe(Number(token));
    expect(events[0].value.bb_upper).toBe('1.2300');
    expect(events[1].p.m).toBe(Number(token));
    expect(events[1].v.bbu).toBe('1.2300');
    expect(events[2].event_params.multiplier).toBe(Number(token));
    expect(events[3].ep.mul).toBe(Number(token));
    ws.close();
  },
);

test.each([false, true])('ticker dates preserve number, null and omission (simple=%s)', (simple) => {
  const ws = new WsPublicWS(client());
  const received: any[] = [];
  ws.on('event', (event) => received.push(event));
  const kind = simple ? '"ty":"ticker"' : '"type":"ticker"';
  const key = simple ? 'dd' : 'delisting_date';
  mockSockets[0]!.emit(
    'message',
    Buffer.from(
      `[ {${kind}, "${key}":{"year":2026,"month":1.0,"day":2e0}}, {${kind},"${key}":null},{${kind}} ]`,
    ),
  );
  expect(received[0][0][key]).toEqual({ year: 2026, month: 1, day: 2 });
  expect(received[0][1][key]).toBeNull();
  expect(received[0][2][key]).toBeUndefined();
  ws.close();
});

test.each([false, true, WsEndpoint.Info])('manager supports legacy boolean and enum %s', async (endpoint) => {
  const manager =
    typeof endpoint === 'boolean' ?
      new WsStreamManager(client(), [], endpoint, { maxRetries: 0 })
    : new WsStreamManager(client(), [], endpoint, { maxRetries: 0 });
  const iterator = manager[Symbol.asyncIterator]();
  const first = iterator.next();
  await settle();
  const socket = mockSockets[0]!;
  socket.open();
  await settle();
  socket.emit('message', Buffer.from('{"status":"UP"}'));
  await first;
  manager.close();
  await iterator.return(undefined);
});

test('over-limit info subscription reaches transport and server error is a message', async () => {
  const manager = client().wsStream.indicator(
    Array.from({ length: 101 }, (_, i) => `KRW-${i}`),
    {
      timeframe: '5m',
      indicators: [{ type: 'rsi', params: { period: 14 } }],
      maxRetries: 0,
    },
  );
  const iterator = manager[Symbol.asyncIterator]();
  const first = iterator.next();
  await settle();
  const socket = mockSockets[0]!;
  socket.open();
  await settle();
  expect(JSON.parse(socket.sent[0]!)[1].codes).toHaveLength(101);
  socket.emit('message', Buffer.from('{"error":{"name":"TOO_MANY","message":"limit"}}'));
  expect(await first).toMatchObject({ value: { error: { name: 'TOO_MANY' } } });
  manager.close();
  await iterator.return(undefined);
});

test('wrapper returns numeric settings and preserves calculation tokens', async () => {
  const { manager, socket, first, iterator } = await openStream(WsEndpoint.Info);
  socket.emit(
    'message',
    Buffer.from('{"ty":"indicator","ind":"bollinger_bands","p":{"m":2.5e0},"v":{"bbu":1.2300}}'),
  );
  expect(await first).toMatchObject({ value: { p: { m: 2.5 }, v: { bbu: '1.2300' } } });
  manager.close();
  await iterator.return(undefined);
});

test('public wrapper ticker dates remain numeric', async () => {
  const { manager, socket, first, iterator } = await openStream(WsEndpoint.Public);
  socket.emit('message', Buffer.from('{"ty":"ticker","dd":{"year":2026,"month":1.0,"day":2e0}}'));
  expect(await first).toMatchObject({ value: { dd: { year: 2026, month: 1, day: 2 } } });
  manager.close();
  await iterator.return(undefined);
});

test('REST account response preserves integer and decimal strings through the real client', async () => {
  const fetch = jest.fn(
    async () =>
      new Response(
        '[{"currency":"KRW","balance":9007199254740993,"locked":-9007199254740993,"avg_buy_price":1.2300,"avg_buy_price_modified":false,"unit_currency":"KRW"}]',
        { headers: { 'Content-Type': 'application/json' } },
      ),
  );
  const c = new Upbit({ accessKey: 'access', secretKey: 'secret', fetch });
  const accounts = await c.accounts.list();
  expect(accounts[0]).toMatchObject({
    balance: '9007199254740993',
    locked: '-9007199254740993',
    avg_buy_price: '1.2300',
  });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test.each(['public', 'private', 'info'] as const)(
  '%s resource preserves integer source with numeric timestamp',
  (endpoint) => {
    const c = client();
    const ws =
      endpoint === 'public' ? new WsPublicWS(c)
      : endpoint === 'private' ? new WsPrivateWS(c)
      : new WsInfoWS(c);
    const received: unknown[] = [];
    (ws as { on(event: 'event', listener: (event: unknown) => void): unknown }).on('event', (event) =>
      received.push(event),
    );
    mockSockets[0]!.emit(
      'message',
      Buffer.from(
        endpoint === 'info' ?
          '[{"type":"indicator","indicator":"macd","params":{"fast":12},"value":{"macd":9007199254740993},"timestamp":123},{"ty":"indicator","ind":"macd","p":{"f":12},"v":{"macd":-9007199254740993},"tms":123}]'
        : '[{"type":"trade","trade_price":9007199254740993,"timestamp":123},{"ty":"myOrder","p":-9007199254740993,"tms":123}]',
      ),
    );
    expect(received).toEqual([
      endpoint === 'info' ?
        [
          {
            type: 'indicator',
            indicator: 'macd',
            params: { fast: 12 },
            value: { macd: '9007199254740993' },
            timestamp: 123,
          },
          { ty: 'indicator', ind: 'macd', p: { f: 12 }, v: { macd: '-9007199254740993' }, tms: 123 },
        ]
      : [
          { type: 'trade', trade_price: '9007199254740993', timestamp: 123 },
          { ty: 'myOrder', p: '-9007199254740993', tms: 123 },
        ],
    ]);
    ws.close();
  },
);

test.each(Object.values(WsEndpoint))('%s wrapper preserves large integer string fields', async (endpoint) => {
  const { manager, socket, first, iterator } = await openStream(endpoint);
  socket.emit('message', Buffer.from('{"status":"UP","price":9007199254740993,"timestamp":123}'));
  expect(await first).toMatchObject({ value: { price: '9007199254740993', timestamp: 123 } });
  manager.close();
  await iterator.return(undefined);
});

// Use production connections and parsers with only ws mocked.
for (const endpoint of ['public', 'private'] as const) {
  test.each(['DEFAULT', 'SIMPLE', 'JSON_LIST', 'SIMPLE_LIST'] as const)(
    `${endpoint} direct %s forwards controls in frame order only through common receivers`,
    async (format) => {
      const c = client();
      const connection = endpoint === 'public' ? new WsPublicWS(c) : new WsPrivateWS(c);
      const socket = mockSockets[0]!;
      socket.open();
      const iterator = connection.stream();
      await iterator.next();
      const received: unknown[] = [];
      const typed: unknown[] = [];
      if (connection instanceof WsPublicWS) connection.on('event', (event) => received.push(event));
      else connection.on('event', (event) => received.push(event));
      if (connection instanceof WsPublicWS) connection.on('ticker', (event) => typed.push(event));
      else connection.on('myOrder', (event) => typed.push(event));
      const simple = format.includes('SIMPLE');
      const control =
        simple ?
          { mthd: 'LIST_SUBSCRIPTIONS', rslt: [], tckt: 't' }
        : { method: 'LIST_SUBSCRIPTIONS', result: [], ticket: 't' };
      const data =
        simple ?
          { ty: endpoint === 'public' ? 'ticker' : 'myOrder', tp: '1' }
        : { type: endpoint === 'public' ? 'ticker' : 'myOrder', trade_price: '1' };
      socket.emit('message', Buffer.from(JSON.stringify(control)));
      const frame = [data, control, { status: 'UP' }, control, data];
      socket.emit('message', Buffer.from(JSON.stringify(frame)));
      expect(received).toEqual([control, frame]);
      expect(typed).toEqual([]);
      for (const message of [control, frame]) {
        expect(await iterator.next()).toEqual({ value: { type: 'message', message }, done: false });
      }
      await iterator.return?.();
      connection.close();
    },
  );
}

test('legacy direct sends remain unchanged and private mixed requests preserve all fields', () => {
  const c = client();
  const publicConnection = new WsPublicWS(c);
  const privateConnection = new WsPrivateWS(c);
  mockSockets.forEach((socket) => socket.open());
  for (const format of ['DEFAULT', 'SIMPLE', 'JSON_LIST', 'SIMPLE_LIST'] as const) {
    const request = [{ ticket: 't' }, { format }];
    publicConnection.send(request);
    privateConnection.send(request);
    expect(JSON.parse(mockSockets[0]!.sent.at(-1)!)).toEqual(request);
    expect(JSON.parse(mockSockets[1]!.sent.at(-1)!)).toEqual(request);
  }
  privateConnection.send([
    { ticket: 'mixed' },
    { type: 'myOrder', codes: ['KRW-BTC'] },
    { type: 'myAsset' },
    { type: 'announcement', categories: ['trading'], include_body: true },
  ]);
  expect(JSON.parse(mockSockets[1]!.sent.at(-1)!)).toEqual([
    { ticket: 'mixed' },
    { type: 'myOrder', codes: ['KRW-BTC'] },
    { type: 'myAsset' },
    { type: 'announcement', categories: ['trading'], include_body: true },
  ]);
  expect(mockSockets).toHaveLength(2);
  publicConnection.close();
  privateConnection.close();
});

const supplementalFactories = [
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.ticker([], { ...formatOptions(format) }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.trade([], { ...formatOptions(format) }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.orderbook([], { ...formatOptions(format) }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.candle([], { interval: '1m', ...formatOptions(format) }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.myOrder([], { ...formatOptions(format) }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) => c.wsStream.myAsset({ ...formatOptions(format) }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.subscribe({ ticker: [], trade: [], ...formatOptions(format) }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.announcement({ ...formatOptions(format) }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.indicator([], {
      timeframe: '5m',
      indicators: [{ type: 'rsi', params: { period: 14 } }],
      ...formatOptions(format),
    }),
  (c: Upbit, format?: import('../../src').WsStreamFormat) =>
    c.wsStream.indicatorSignal([], {
      timeframe: '5m',
      indicators: [
        { type: 'rsi', trigger: 'oversold', params: { period: 14 }, event_params: { threshold: 20 } },
      ],
      ...formatOptions(format),
    }),
];
function formatOptions(format?: import('../../src').WsStreamFormat) {
  return { retryDelayMs: 1, ...(format === undefined ? {} : { format }) };
}
const factoryFormatCases = supplementalFactories.flatMap((factory, index) => {
  if (index === 0) {
    return (['DEFAULT', 'SIMPLE', 'JSON_LIST', 'SIMPLE_LIST', undefined] as const).map((format) => ({
      factory,
      index,
      format,
    }));
  }
  const format = index >= 8 ? ('DEFAULT' as const) : (undefined as undefined);
  return [{ factory, index, format }];
});
test.each(factoryFormatCases)(
  'factory $index keeps $format in initial subscription, query and reconnect',
  async ({ factory, index, format }) => {
    jest.useFakeTimers();
    const manager = factory(client(), format);
    const iterator = manager[Symbol.asyncIterator]();
    const pendingMessage = iterator.next();
    await settle();
    const first = mockSockets[0]!;
    first.open();
    await settle();
    const expectedFormat = format ?? (index >= 8 ? 'DEFAULT' : undefined);
    const checkFormat = (text: string) => {
      const fields = JSON.parse(text) as Array<{ format?: string }>;
      expect(fields.filter((field) => 'format' in field)).toEqual(
        expectedFormat === undefined ? [] : [{ format: expectedFormat }],
      );
    };
    checkFormat(first.sent[0]!);
    const query = manager.listSubscriptions();
    checkFormat(first.sent[1]!);
    respond(first, [], format?.includes('SIMPLE'));
    await query;
    first.close(1006);
    await jest.advanceTimersByTimeAsync(10);
    const second = mockSockets[1]!;
    second.open();
    await settle();
    checkFormat(second.sent[0]!);
    second.emit('message', Buffer.from('{"status":"UP"}'));
    await pendingMessage;
    manager.close();
    await iterator.return(undefined);
    expect(jest.getTimerCount()).toBe(0);
  },
);

for (const format of ['DEFAULT', 'SIMPLE', 'JSON_LIST', 'SIMPLE_LIST'] as const) {
  test(`direct ${format} resolves on/once/emitted with the selected response fields`, async () => {
    const c = client();
    const publicConnection = new WsPublicWS(c);
    const privateConnection = new WsPrivateWS(c);
    const publicEvents: unknown[] = [];
    const privateEvents: unknown[] = [];
    publicConnection.on('ticker', (event) => publicEvents.push(event));
    publicConnection.once('ticker', (event) => publicEvents.push(event));
    privateConnection.on('myOrder', (event) => privateEvents.push(event));
    privateConnection.once('myOrder', (event) => privateEvents.push(event));
    const ticker = publicConnection.emitted('ticker');
    const order = privateConnection.emitted('myOrder');
    const publicEvent =
      format.includes('SIMPLE') ? { ty: 'ticker', tp: '1' } : { type: 'ticker', trade_price: '1' };
    const privateEvent =
      format.includes('SIMPLE') ? { ty: 'myOrder', uid: 'order' } : { type: 'myOrder', uuid: 'order' };
    for (const [index, event] of [publicEvent, privateEvent].entries()) {
      mockSockets[index]!.emit(
        'message',
        Buffer.from(JSON.stringify(format.endsWith('LIST') ? [event] : event)),
      );
      mockSockets[index]!.emit(
        'message',
        Buffer.from(JSON.stringify(format.endsWith('LIST') ? [event] : event)),
      );
    }
    if (format === 'DEFAULT') {
      expect(await ticker).toEqual(publicEvent);
      expect(await order).toEqual(privateEvent);
      expect(publicEvents).toEqual([publicEvent, publicEvent, publicEvent]);
      expect(privateEvents).toEqual([privateEvent, privateEvent, privateEvent]);
    } else {
      expect(publicEvents).toEqual([]);
      expect(privateEvents).toEqual([]);
    }
    publicConnection.close();
    privateConnection.close();
  });
}
