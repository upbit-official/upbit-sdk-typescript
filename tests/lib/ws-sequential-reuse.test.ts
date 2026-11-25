import Upbit from '../../src';
import type { WsStreamOptions } from '../../src/lib/ws';

interface TestSocket {
  readyState: number;
  sent: string[];
  deferClose: boolean;
  open(): void;
  message(value: unknown): void;
  remoteClose(code?: number, reason?: string): void;
  emit(event: string, ...args: unknown[]): boolean;
  listenerCount(event: string): number;
}

const mockSockets: TestSocket[] = [];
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
      deferClose = false;
      constructor() {
        super();
        mockSockets.push(this);
      }
      send(data: string) {
        this.sent.push(data);
      }
      ping() {}
      open() {
        this.readyState = 1;
        this.emit('open');
      }
      message(value: unknown) {
        this.emit('message', Buffer.from(JSON.stringify(value)));
      }
      remoteClose(code = 1000, reason = 'peer closed') {
        this.readyState = 3;
        this.emit('close', code, Buffer.from(reason));
      }
      close(code = 1000, reason = '') {
        if (this.readyState === 3) return;
        if (this.deferClose) this.readyState = 2;
        else this.remoteClose(code, reason);
      }
    },
  };
});

const client = () => new Upbit({ accessKey: 'synthetic-access', secretKey: 'synthetic-secret' });
const wrappers = [
  ['public', (options: WsStreamOptions) => client().wsStream.ticker(['KRW-BTC'], options)],
  ['private', (options: WsStreamOptions) => client().wsStream.myAsset(options)],
  [
    'info',
    (options: WsStreamOptions) =>
      client().wsStream.indicator(['KRW-BTC'], {
        timeframe: '5m',
        indicators: [{ type: 'rsi', params: { period: 14 } }],
        ...options,
      }),
  ],
] as const;

const settle = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
const receive = async (iterator: AsyncGenerator<unknown>, socketIndex: number, status: string) => {
  const pending = iterator.next();
  expect(mockSockets).toHaveLength(socketIndex + 1);
  const socket = mockSockets[socketIndex]!;
  socket.open();
  socket.message({ status });
  expect(await pending).toEqual({ value: { status }, done: false });
  expect(socket.sent).toHaveLength(1);
  return socket;
};
const expectCleaned = () => {
  expect(jest.getTimerCount()).toBe(0);
  for (const socket of mockSockets) {
    expect(socket.readyState).toBe(3);
    expect(socket.listenerCount('message')).toBe(0);
    expect(socket.listenerCount('error')).toBe(0);
  }
};

beforeEach(() => {
  mockSockets.length = 0;
  jest.useFakeTimers();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test.each(wrappers)('%s reuses the manager after closing and ending its iterator', async (_name, make) => {
  const manager = make({});
  const first = manager[Symbol.asyncIterator]();
  await receive(first, 0, 'first');
  manager.close();
  expect((await first.next()).done).toBe(true);
  const second = manager[Symbol.asyncIterator]();
  await receive(second, 1, 'second');
  expect((await first.next()).done).toBe(true);
  await second.return(undefined);
  expectCleaned();
});

test.each(wrappers)('%s can start after close before the first connection', async (_name, make) => {
  const manager = make({});
  manager.close();
  expect(mockSockets).toHaveLength(0);
  const iterator = manager[Symbol.asyncIterator]();
  await receive(iterator, 0, 'first');
  await iterator.return(undefined);
  expectCleaned();
});

test.each(wrappers)('%s can start an unstarted iterator after close', async (_name, make) => {
  const manager = make({});
  const iterator = manager[Symbol.asyncIterator]();
  manager.close();
  expect(mockSockets).toHaveLength(0);
  await receive(iterator, 0, 'first');
  await iterator.return(undefined);
  expectCleaned();
});

test.each(wrappers)('%s reuses the manager after for-await break finishes', async (_name, make) => {
  const manager = make({});
  const seen: unknown[] = [];
  const consume = (async () => {
    for await (const event of manager) {
      seen.push(event);
      break;
    }
  })();
  mockSockets[0]!.open();
  mockSockets[0]!.message({ status: 'first' });
  await consume;
  expect(seen).toEqual([{ status: 'first' }]);
  const second = manager[Symbol.asyncIterator]();
  await receive(second, 1, 'second');
  await second.return(undefined);
  expectCleaned();
});

test.each(wrappers)('%s closes the initial handshake and allows a new iterator', async (_name, make) => {
  const manager = make({});
  const first = manager[Symbol.asyncIterator]();
  const pending = first.next();
  expect(mockSockets[0]!.readyState).toBe(0);
  manager.close();
  expect((await pending).done).toBe(true);
  // A late open from the old physical connection must not resubscribe.
  mockSockets[0]!.emit('open');
  expect(mockSockets[0]!.sent).toEqual([]);
  const second = manager[Symbol.asyncIterator]();
  await receive(second, 1, 'second');
  await second.return(undefined);
  expectCleaned();
});

test.each(wrappers)('%s cancels retry delay before a new iterator starts', async (_name, make) => {
  const onReconnect = jest.fn();
  const manager = make({ retryDelayMs: 50, onReconnect });
  const first = manager[Symbol.asyncIterator]();
  const socket = await receive(first, 0, 'first');
  socket.remoteClose(1011);
  const pending = first.next();
  await settle();
  expect(jest.getTimerCount()).toBe(1);
  manager.close();
  expect((await pending).done).toBe(true);
  await jest.advanceTimersByTimeAsync(100);
  expect(mockSockets).toHaveLength(1);
  expect(onReconnect).not.toHaveBeenCalled();
  const second = manager[Symbol.asyncIterator]();
  await receive(second, 1, 'second');
  await second.return(undefined);
  expectCleaned();
});

test.each(wrappers)('%s cancels replacement handshake before a new iterator starts', async (_name, make) => {
  const onReconnect = jest.fn();
  const manager = make({ retryDelayMs: 50, onReconnect });
  const first = manager[Symbol.asyncIterator]();
  const socket = await receive(first, 0, 'first');
  socket.remoteClose(1011);
  const pending = first.next();
  await jest.advanceTimersByTimeAsync(50);
  expect(mockSockets).toHaveLength(2);
  expect(mockSockets[1]!.readyState).toBe(0);
  manager.close();
  expect((await pending).done).toBe(true);
  mockSockets[1]!.emit('open');
  expect(mockSockets[1]!.sent).toEqual([]);
  await jest.advanceTimersByTimeAsync(100);
  expect(mockSockets).toHaveLength(2);
  expect(onReconnect).toHaveBeenCalledTimes(1);
  const second = manager[Symbol.asyncIterator]();
  await receive(second, 2, 'second');
  await second.return(undefined);
  expectCleaned();
});

test.each(wrappers)(
  '%s keeps the new connection when the old physical close is delayed',
  async (_name, make) => {
    const manager = make({});
    const first = manager[Symbol.asyncIterator]();
    const oldSocket = await receive(first, 0, 'first');
    oldSocket.deferClose = true;
    await first.return(undefined);
    expect(oldSocket.readyState).toBe(2);
    const second = manager[Symbol.asyncIterator]();
    const newSocket = await receive(second, 1, 'second');
    oldSocket.remoteClose();
    const pending = second.next();
    newSocket.message({ status: 'after old close' });
    expect(await pending).toEqual({ value: { status: 'after old close' }, done: false });
    await second.return(undefined);
    expectCleaned();
  },
);

test.each(wrappers)('%s still reuses the manager after server normal closure', async (_name, make) => {
  const manager = make({});
  const first = manager[Symbol.asyncIterator]();
  const socket = await receive(first, 0, 'first');
  socket.remoteClose(1000);
  expect((await first.next()).done).toBe(true);
  const second = manager[Symbol.asyncIterator]();
  await receive(second, 1, 'second');
  await second.return(undefined);
  expectCleaned();
});
