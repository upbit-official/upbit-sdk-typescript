import Upbit from '../../src';
import { WsPublicWS } from '../../src/resources/ws-public/ws';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { WsInfoWS } from '../../src/resources/ws-info/ws';
import type { WsStreamOptions } from '../../src/lib/ws';

const mockSockets: any[] = [];
jest.mock('ws', () => {
  const { EventEmitter } = jest.requireActual<typeof import('node:events')>('node:events');
  return {
    WebSocket: class extends EventEmitter {
      static OPEN = 1;
      readyState = 0;
      sent: string[] = [];
      pings: Buffer[] = [];
      options: any;
      constructor(_url: URL, options: any) {
        super();
        this.options = options;
        mockSockets.push(this);
      }
      open() {
        this.readyState = 1;
        this.emit('open');
      }
      send(data: string) {
        this.sent.push(data);
      }
      ping(payload: Buffer) {
        this.pings.push(payload);
      }
      terminate() {
        this.close(1006);
      }
      close(code = 1000) {
        this.readyState = 3;
        this.emit('close', code, Buffer.from(''));
      }
    },
  };
});

const client = () => new Upbit({ accessKey: 'key', secretKey: 'secret' });
const resources = [
  ['public', (opts: any) => new WsPublicWS(client(), undefined, opts)],
  ['private', (opts: any) => new WsPrivateWS(client(), undefined, opts)],
  ['info', (opts: any) => new WsInfoWS(client(), undefined, opts)],
] as const;
const wrappers = [
  ['public', (opts: WsStreamOptions) => client().wsStream.ticker(['KRW-BTC'], opts)],
  ['private', (opts: WsStreamOptions) => client().wsStream.myAsset(opts)],
  [
    'info',
    (opts: WsStreamOptions) =>
      client().wsStream.indicator(['KRW-BTC'], { timeframe: '5m', indicators: [], ...opts }),
  ],
  ['public multi', (opts: WsStreamOptions) => client().wsStream.subscribe({ ticker: ['KRW-BTC'], ...opts })],
  [
    'private multi',
    (opts: WsStreamOptions) => client().wsStream.subscribePrivate({ myAsset: true, ...opts }),
  ],
  [
    'info multi',
    (opts: WsStreamOptions) =>
      client().wsStream.subscribeInfo({
        indicator: { codes: ['KRW-BTC'], timeframe: '5m', indicators: [] },
        ...opts,
      }),
  ],
] as const;

beforeEach(() => {
  mockSockets.length = 0;
  jest.useFakeTimers();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test.each(resources)('%s direct default ping waits for matching pong and timeout', (_, make) => {
  const resource = make({});
  const socket = mockSockets[0];
  jest.advanceTimersByTime(30_000);
  expect(socket.pings).toHaveLength(0);
  socket.open();
  jest.advanceTimersByTime(19_999);
  expect(socket.pings).toHaveLength(0);
  jest.advanceTimersByTime(1);
  expect(socket.pings).toHaveLength(1);
  socket.emit('pong', Buffer.from('other'));
  jest.advanceTimersByTime(19_999);
  expect(socket.readyState).toBe(1);
  jest.advanceTimersByTime(1);
  expect(socket.readyState).toBe(3);
  expect(socket.listenerCount('pong')).toBe(0);
  expect(jest.getTimerCount()).toBe(0);
  resource.close();
});

test.each(resources)('%s direct options disable pings or disable timeout independently', (_, make) => {
  let resource = make({ pingInterval: null });
  let socket = mockSockets.at(-1);
  socket.open();
  jest.advanceTimersByTime(100_000);
  expect(socket.pings).toHaveLength(0);
  resource.close();
  resource = make({ pingInterval: 100, pingTimeout: null });
  socket = mockSockets.at(-1);
  expect(socket.options.pingInterval).toBeUndefined();
  expect(socket.options.pingTimeout).toBeUndefined();
  socket.open();
  jest.advanceTimersByTime(350);
  expect(socket.pings).toHaveLength(3);
  expect(socket.readyState).toBe(1);
  resource.close();
  expect(socket.listenerCount('pong')).toBe(0);
  expect(jest.getTimerCount()).toBe(0);
});

test.each(resources)('%s direct custom timeout does not accumulate while interval is shorter', (_, make) => {
  const resource = make({ pingInterval: 10, pingTimeout: 35 });
  const socket = mockSockets[0];
  socket.open();
  jest.advanceTimersByTime(30);
  expect(socket.pings).toHaveLength(1);
  expect(jest.getTimerCount()).toBe(2);
  socket.emit('pong', socket.pings[0]);
  expect(jest.getTimerCount()).toBe(1);
  jest.advanceTimersByTime(10);
  expect(socket.pings).toHaveLength(2);
  jest.advanceTimersByTime(35);
  expect(socket.readyState).toBe(3);
  expect(jest.getTimerCount()).toBe(0);
  resource.close();
});

test.each(wrappers)(
  '%s wrapper passes heartbeat options and signals readiness without data',
  async (_, make) => {
    const ready = jest.fn();
    const stream = make({ pingInterval: 25, pingTimeout: null, onReady: ready });
    const iterator = stream[Symbol.asyncIterator]();
    const pending = iterator.next();
    const socket = mockSockets[0];
    expect(ready).not.toHaveBeenCalled();
    socket.open();
    expect(socket.sent).toHaveLength(1);
    expect(ready).toHaveBeenCalledTimes(1);
    const query = stream.listSubscriptions(500);
    const ticket = JSON.parse(socket.sent[1])[0].ticket;
    socket.emit('message', Buffer.from(JSON.stringify({ method: 'LIST_SUBSCRIPTIONS', ticket, result: [] })));
    await expect(query).resolves.toMatchObject({ ticket });
    jest.advanceTimersByTime(75);
    expect(socket.pings).toHaveLength(3);
    stream.close();
    await pending;
    await iterator.return(undefined);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(wrappers)(
  '%s wrapper timeout reconnects, resubscribes, and old close cannot cancel new timer',
  async (_, make) => {
    const ready = jest.fn();
    const stream = make({ pingInterval: 10, pingTimeout: 15, retryDelayMs: 1, onReady: ready });
    const iterator = stream[Symbol.asyncIterator]();
    const pending = iterator.next();
    const old = mockSockets[0];
    old.open();
    await jest.advanceTimersByTimeAsync(26);
    expect(mockSockets).toHaveLength(2);
    const next = mockSockets[1];
    next.open();
    expect(ready).toHaveBeenCalledTimes(2);
    expect(next.sent).toHaveLength(1);
    old.emit('close', 1006, Buffer.from('late'));
    await jest.advanceTimersByTimeAsync(10);
    expect(next.pings).toHaveLength(1);
    next.emit('pong', next.pings[0]);
    stream.close();
    await pending;
    await iterator.return(undefined);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test('onReady is not called on a failed send or a close during send', async () => {
  for (const mode of ['throw', 'close']) {
    const ready = jest.fn();
    const stream = client().wsStream.myAsset({ onReady: ready });
    const iterator = stream[Symbol.asyncIterator]();
    const pending = iterator.next();
    const observed = pending.catch(() => undefined);
    const socket = mockSockets.at(-1);
    socket.send = () => {
      if (mode === 'throw') throw new Error('send failed');
      socket.close();
    };
    socket.open();
    await observed;
    expect(ready).not.toHaveBeenCalled();
    stream.close();
    await iterator.return(undefined);
    expect(jest.getTimerCount()).toBe(0);
  }
});

test.each(resources)(
  '%s direct reconnect starts a fresh heartbeat and cleans up on error',
  async (_, make) => {
    const resource = make({
      pingInterval: 10,
      pingTimeout: 15,
      reconnect: { onReconnecting: () => {}, initialDelay: 1 },
    });
    const old = mockSockets[0];
    old.open();
    await jest.advanceTimersByTimeAsync(26);
    expect(mockSockets).toHaveLength(2);
    const next = mockSockets[1];
    next.open();
    old.emit('close', 1006, Buffer.from('late'));
    await jest.advanceTimersByTimeAsync(10);
    expect(next.pings).toHaveLength(1);
    (resource as WsPublicWS).on('error', () => {});
    next.emit('error', new Error('network error'));
    expect(next.listenerCount('pong')).toBe(0);
    expect(jest.getTimerCount()).toBe(0);
    resource.close();
  },
);

test('invalid heartbeat timer values fail before opening a socket', () => {
  for (const value of [0, -1, Infinity, NaN, 2_147_483_648]) {
    expect(() => new WsPublicWS(client(), undefined, { pingInterval: value })).toThrow(RangeError);
    expect(() => new WsInfoWS(client(), undefined, { pingTimeout: value })).toThrow(RangeError);
  }
  expect(mockSockets).toHaveLength(0);
});

test('a failed handshake rejects the first next without signaling readiness', async () => {
  const ready = jest.fn();
  const stream = new Upbit({ accessKey: null, secretKey: null }).wsStream.myAsset({ onReady: ready });
  const iterator = stream[Symbol.asyncIterator]();
  await expect(iterator.next()).rejects.toThrow('requires accessKey and secretKey');
  expect(ready).not.toHaveBeenCalled();
  expect(mockSockets).toHaveLength(0);
  await iterator.return(undefined);
});
