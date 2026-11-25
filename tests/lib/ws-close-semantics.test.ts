import Upbit from '../../src';
import { WsPublicWS } from '../../src/resources/ws-public/ws';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { WsInfoWS } from '../../src/resources/ws-info/ws';
import type { WsStreamOptions } from '../../src/lib/ws';

interface TestSocket {
  readyState: number;
  closeResult?: number;
  send(): void;
  open(): void;
  remoteClose(code: number, reason?: string): void;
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
      closeResult?: number;
      constructor() {
        super();
        mockSockets.push(this);
      }
      send() {}
      ping() {}
      open() {
        this.readyState = 1;
        this.emit('open');
      }
      remoteClose(code: number, reason = 'peer closed') {
        this.readyState = 3;
        this.emit('close', code, Buffer.from(reason));
      }
      close(code = 1000, reason = '') {
        if (this.readyState !== 3) this.remoteClose(this.closeResult ?? code, reason);
      }
    },
  };
});

const client = () => new Upbit({ accessKey: 'mock-access', secretKey: 'mock-secret' });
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
const expectCleaned = () => {
  expect(jest.getTimerCount()).toBe(0);
  for (const socket of mockSockets) {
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

describe.each([
  ['open', 1],
  ['closing', 2],
] as const)('%s transport error while consuming', (_state, readyState) => {
  describe.each([0, 2])('with retry budget %i', (maxRetries) => {
    test.each(wrappers)('%s drains buffered messages before completing', async (_name, make) => {
      const onDisconnect = jest.fn();
      const onReconnect = jest.fn();
      const iterator = make({ maxRetries, onDisconnect, onReconnect })[Symbol.asyncIterator]();
      const first = iterator.next();
      const socket = mockSockets[0]!;
      socket.open();
      socket.emit('message', Buffer.from('{"status":"first"}'));
      expect((await first).value).toEqual({ status: 'first' });

      socket.emit('message', Buffer.from('{"status":"buffered"}'));
      socket.readyState = readyState;
      socket.emit('error', new Error('receiver failed'));

      expect((await iterator.next()).value).toEqual({ status: 'buffered' });
      expect(onDisconnect).not.toHaveBeenCalled();
      expect((await iterator.next()).done).toBe(true);
      expect(onDisconnect).toHaveBeenCalledTimes(1);
      expect(onDisconnect).toHaveBeenCalledWith(1000, '');
      expect(onReconnect).not.toHaveBeenCalled();
      expect(mockSockets).toHaveLength(1);
      expectCleaned();
    });
  });
});

test.each(wrappers)('%s rejects a transport error while waiting for a message', async (_name, make) => {
  const onDisconnect = jest.fn();
  const onReconnect = jest.fn();
  const iterator = make({ maxRetries: 2, onDisconnect, onReconnect })[Symbol.asyncIterator]();
  const first = iterator.next();
  const socket = mockSockets[0]!;
  socket.open();
  socket.emit('message', Buffer.from('{"status":"first"}'));
  await first;

  const rejected = expect(iterator.next()).rejects.toThrow('receiver failed while waiting');
  socket.readyState = 2;
  socket.emit('error', new Error('receiver failed while waiting'));
  await rejected;

  expect((await iterator.next()).done).toBe(true);
  expect(onDisconnect).not.toHaveBeenCalled();
  expect(onReconnect).not.toHaveBeenCalled();
  expect(mockSockets).toHaveLength(1);
  expectCleaned();
});

test.each(wrappers)('%s rejects an error before the first successful open', async (_name, make) => {
  const iterator = make({ maxRetries: 2 })[Symbol.asyncIterator]();
  const rejected = expect(iterator.next()).rejects.toThrow('initial handshake failed');
  const socket = mockSockets[0]!;
  socket.readyState = 2;
  socket.emit('error', new Error('initial handshake failed'));
  await rejected;

  expect((await iterator.next()).done).toBe(true);
  expect(mockSockets).toHaveLength(1);
  expectCleaned();
});

test.each(wrappers)('%s rejects an initial subscription send failure after open', async (_name, make) => {
  const iterator = make({ maxRetries: 2 })[Symbol.asyncIterator]();
  const rejected = expect(iterator.next()).rejects.toThrow('initial subscription send failed');
  const socket = mockSockets[0]!;
  jest.spyOn(socket, 'send').mockImplementation(() => {
    throw new Error('initial subscription send failed');
  });
  socket.open();
  await rejected;

  expect((await iterator.next()).done).toBe(true);
  expect(mockSockets).toHaveLength(1);
  expectCleaned();
});

test.each(wrappers)(
  '%s zero retry budget rejects recoverable 1006 instead of completing',
  async (_name, make) => {
    const onDisconnect = jest.fn();
    const onReconnect = jest.fn();
    const manager = make({ maxRetries: 0, onDisconnect, onReconnect });
    const iterator = manager[Symbol.asyncIterator]();
    const rejected = expect(iterator.next()).rejects.toThrow(
      /reconnect failed after 0 attempts.*close code: 1006/,
    );
    mockSockets[0]!.open();
    mockSockets[0]!.remoteClose(1006);
    await rejected;
    expect(onDisconnect).toHaveBeenCalledWith(1006, 'peer closed');
    expect(onReconnect).not.toHaveBeenCalled();
    expect(mockSockets).toHaveLength(1);
    expect((await iterator.next()).done).toBe(true);
    expectCleaned();
  },
);

test.each(wrappers)(
  '%s zero-budget failure waits for buffered frames to be consumed',
  async (_name, make) => {
    const onDisconnect = jest.fn();
    const manager = make({ maxRetries: 0, onDisconnect });
    const iterator = manager[Symbol.asyncIterator]();
    const first = iterator.next();
    mockSockets[0]!.open();
    mockSockets[0]!.emit('message', Buffer.from('{"status":"first"}'));
    expect((await first).value).toEqual({ status: 'first' });
    mockSockets[0]!.emit('message', Buffer.from('{"status":"buffered"}'));
    mockSockets[0]!.remoteClose(1006);
    expect((await iterator.next()).value).toEqual({ status: 'buffered' });
    expect(onDisconnect).not.toHaveBeenCalled();
    await expect(iterator.next()).rejects.toThrow(/after 0 attempts.*1006/);
    expect(onDisconnect).toHaveBeenCalledTimes(1);
    expect(mockSockets).toHaveLength(1);
    expectCleaned();
  },
);

test.each(wrappers)('%s normal 1000 close completes with zero retry budget', async (_name, make) => {
  const onDisconnect = jest.fn();
  const onReconnect = jest.fn();
  const iterator = make({ maxRetries: 0, onDisconnect, onReconnect })[Symbol.asyncIterator]();
  const pending = iterator.next();
  mockSockets[0]!.open();
  mockSockets[0]!.remoteClose(1000, 'normal close');
  expect((await pending).done).toBe(true);
  expect(onDisconnect).toHaveBeenCalledWith(1000, 'normal close');
  expect(onReconnect).not.toHaveBeenCalled();
  expect(mockSockets).toHaveLength(1);
  expectCleaned();
});

test.each(wrappers)(
  '%s non-recoverable 1008 rejects independently of the retry budget',
  async (_name, make) => {
    const onDisconnect = jest.fn();
    const onReconnect = jest.fn();
    const iterator = make({ maxRetries: 0, onDisconnect, onReconnect })[Symbol.asyncIterator]();
    const rejected = expect(iterator.next()).rejects.toThrow(
      /non-recoverable close code 1008.*policy violation/,
    );
    mockSockets[0]!.open();
    mockSockets[0]!.remoteClose(1008, 'policy violation');
    await rejected;
    expect(onDisconnect).toHaveBeenCalledWith(1008, 'policy violation');
    expect(onReconnect).not.toHaveBeenCalled();
    expect(mockSockets).toHaveLength(1);
    expectCleaned();
  },
);

test.each(wrappers)('%s replacement failures exhaust exactly two generated attempts', async (_name, make) => {
  const onDisconnect = jest.fn();
  const onReconnect = jest.fn();
  const iterator = make({ maxRetries: 2, retryDelayMs: 20, onDisconnect, onReconnect })[
    Symbol.asyncIterator
  ]();
  const rejected = expect(iterator.next()).rejects.toThrow(
    /reconnect failed after 2 attempts.*close code: 1006/,
  );
  mockSockets[0]!.open();
  mockSockets[0]!.remoteClose(1006);
  for (let attempt = 1; attempt <= 2; attempt++) {
    await jest.advanceTimersByTimeAsync(20);
    mockSockets[attempt]!.emit('error', new Error('handshake failed'));
    mockSockets[attempt]!.remoteClose(1006);
    await settle();
  }
  await rejected;
  expect(onDisconnect).toHaveBeenCalledTimes(1);
  expect(onReconnect).toHaveBeenCalledTimes(2);
  expect(mockSockets).toHaveLength(3);
  expectCleaned();
});

test.each(wrappers)(
  '%s non-recoverable replacement stops before using the remaining budget',
  async (_name, make) => {
    const onReconnect = jest.fn();
    const iterator = make({ maxRetries: 2, retryDelayMs: 20, onReconnect })[Symbol.asyncIterator]();
    const rejected = expect(iterator.next()).rejects.toThrow(
      /reconnect aborted: non-recoverable close code 1008/,
    );
    mockSockets[0]!.open();
    mockSockets[0]!.remoteClose(1006);
    await jest.advanceTimersByTimeAsync(20);
    mockSockets[1]!.remoteClose(1008, 'policy violation');
    await rejected;
    expect(onReconnect).toHaveBeenCalledTimes(1);
    expect(mockSockets).toHaveLength(2);
    expectCleaned();
  },
);

test.each(wrappers)('%s explicit close completes despite transport reporting 1006', async (_name, make) => {
  const onDisconnect = jest.fn();
  const onReconnect = jest.fn();
  const manager = make({ maxRetries: 0, onDisconnect, onReconnect });
  const iterator = manager[Symbol.asyncIterator]();
  const pending = iterator.next();
  mockSockets[0]!.open();
  mockSockets[0]!.closeResult = 1006;
  manager.close();
  expect((await pending).done).toBe(true);
  expect(onDisconnect).toHaveBeenCalledWith(1006, 'close() called');
  expect(onReconnect).not.toHaveBeenCalled();
  expect(mockSockets).toHaveLength(1);
  expectCleaned();
});

test.each(wrappers)(
  '%s explicit close during retry delay completes without exhausting the budget',
  async (_name, make) => {
    const onReconnect = jest.fn();
    const manager = make({ maxRetries: 1, retryDelayMs: 20, onReconnect });
    const iterator = manager[Symbol.asyncIterator]();
    const pending = iterator.next();
    mockSockets[0]!.open();
    mockSockets[0]!.remoteClose(1006);
    await settle();
    manager.close();
    expect((await pending).done).toBe(true);
    await jest.advanceTimersByTimeAsync(40);
    expect(onReconnect).not.toHaveBeenCalled();
    expect(mockSockets).toHaveLength(1);
    expectCleaned();
  },
);

test.each([
  ['public', WsPublicWS],
  ['private', WsPrivateWS],
  ['info', WsInfoWS],
] as const)('%s direct Resource keeps reconnection disabled with a zero budget', async (_name, Resource) => {
  const onReconnecting = jest.fn();
  const connection = new Resource(client(), undefined, { reconnect: { maxRetries: 0, onReconnecting } });
  const errors: Error[] = [];
  const emitter: { on(event: 'error', listener: (error: Error) => void): unknown } = connection;
  emitter.on('error', (error) => errors.push(error));
  const iterator = connection.stream();
  expect((await iterator.next()).value.type).toBe('connecting');
  mockSockets[0]!.open();
  expect((await iterator.next()).value.type).toBe('open');
  mockSockets[0]!.remoteClose(1006);
  expect((await iterator.next()).value.type).toBe('close');
  expect((await iterator.next()).done).toBe(true);
  expect(errors).toEqual([]);
  expect(onReconnecting).not.toHaveBeenCalled();
  expect(mockSockets).toHaveLength(1);
  connection.close();
  expectCleaned();
});
