import type * as WS from 'ws';
import Upbit from '../../src';
import { WsPublicWS } from '../../src/resources/ws-public/ws';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { WsInfoWS } from '../../src/resources/ws-info/ws';

const mockSockets: any[] = [];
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
      onSend?: () => void;
      constructor(
        _url: unknown,
        readonly options: unknown,
      ) {
        super();
        mockSockets.push(this);
      }
      open() {
        this.readyState = 1;
        this.emit('open');
      }
      send(data: unknown) {
        this.sent.push(String(data));
        this.onSend?.();
      }
      ping() {}
      close(code = 1000, reason = '') {
        if (this.readyState === 3) return;
        if (this.deferClose) this.readyState = 2;
        else this.remoteClose(code, reason);
      }
      remoteClose(code: number, reason = '') {
        this.readyState = 3;
        this.emit('close', code, Buffer.from(reason));
      }
    },
  };
});

const resources = [
  ['public', WsPublicWS],
  ['private', WsPrivateWS],
  ['info', WsInfoWS],
] as const;
const client = () => new Upbit({ accessKey: 'mock-access', secretKey: 'mock-secret' });
const onError = (
  connection: { on(event: 'error', listener: (error: Error) => void): unknown },
  listener: (error: Error) => void,
) => connection.on('error', listener);
const settle = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};

beforeEach(() => {
  mockSockets.length = 0;
  jest.useFakeTimers();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test.each(resources)('%s preserves a socket data field and adopts a replacement', (_name, Resource) => {
  const connection = new Resource(client());
  const original = connection.socket;
  const descriptor = Object.getOwnPropertyDescriptor(connection, 'socket')!;
  expect(descriptor.value).toBe(original);
  expect(descriptor.writable).toBe(true);
  const replacement = new (original.constructor as any)();
  replacement.open();
  connection.socket = replacement;
  connection.send([{ ticket: 'replacement' }]);
  expect(replacement.sent).toEqual(['[{"ticket":"replacement"}]']);
  expect(mockSockets[0].listenerCount('message')).toBe(0);
  connection.close();
});

test('a native subclass field can replace the socket without bypassing the transport', () => {
  class DerivedConnection extends WsPublicWS {
    override socket: WS.WebSocket;
    constructor() {
      super(client());
      const replacement = new (mockSockets[0].constructor as any)();
      replacement.open();
      // Native class fields use DefineProperty rather than an inherited setter.
      Object.defineProperty(this, 'socket', {
        value: replacement,
        writable: true,
        configurable: true,
        enumerable: true,
      });
      this.socket = replacement;
    }
  }
  const connection = new DerivedConnection();
  connection.send([{ ticket: 'subclass' }]);
  expect(mockSockets[0].sent).toEqual([]);
  expect(mockSockets[1].sent).toEqual(['[{"ticket":"subclass"}]']);
  connection.close();
});

test('Info close callback and iterator wait for the actual transport metadata', async () => {
  const connection = new WsInfoWS(client());
  const socket = mockSockets[0];
  socket.open();
  socket.deferClose = true;
  const callback = jest.fn();
  connection.on('close', callback);
  const iterator = connection.stream();
  await iterator.next();
  const received = jest.fn();
  const pending = iterator.next().then((event) => {
    received(event);
    return event;
  });
  connection.close({ code: 1000, reason: 'requested' });
  await settle();
  expect(callback).not.toHaveBeenCalled();
  expect(received).not.toHaveBeenCalled();
  socket.remoteClose(1006, 'peer did not reply');
  expect(callback).toHaveBeenCalledTimes(1);
  expect(callback).toHaveBeenCalledWith(1006, 'peer did not reply');
  expect((await pending).value).toEqual({ type: 'close', code: 1006, reason: 'peer did not reply' });
  expect((await iterator.next()).done).toBe(true);
  expect(socket.listenerCount('message')).toBe(0);
  expect(jest.getTimerCount()).toBe(0);
});

test.each(resources)(
  '%s asynchronous close during replacement handshake does not reconnect or flush',
  async (_name, Resource) => {
    const connection = new Resource(client(), undefined, {
      reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1 },
    });
    onError(connection, () => {});
    mockSockets[0].open();
    mockSockets[0].remoteClose(1006);
    await jest.advanceTimersByTimeAsync(1);
    const socket = mockSockets[1];
    socket.deferClose = true;
    connection.send([{ ticket: 'never sent' }]);
    connection.close();
    socket.open(); // late open must immediately close again, without queue flush
    socket.remoteClose(1006, 'cancelled');
    await jest.advanceTimersByTimeAsync(100);
    expect(mockSockets).toHaveLength(2);
    expect(socket.sent).toEqual([]);
    expect(socket.listenerCount('open')).toBe(0);
    expect(socket.listenerCount('close')).toBe(0);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(['accessKey', 'secretKey'] as const)(
  'private replacement validates %s again after onReconnect',
  async (key) => {
    const sdk = client();
    const manager = sdk.wsStream.myAsset({
      retryDelayMs: 1,
      onReconnect: () => {
        sdk[key] = null;
      },
    });
    const iterator = manager[Symbol.asyncIterator]();
    const pending = expect(iterator.next()).rejects.toThrow(
      'private WebSocket requires accessKey and secretKey',
    );
    mockSockets[0].open();
    await settle();
    mockSockets[0].remoteClose(1006);
    await jest.advanceTimersByTimeAsync(1);
    await pending;
    expect(mockSockets).toHaveLength(1);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test('direct private Resource still permits a connection without credentials', () => {
  const connection = new WsPrivateWS(new Upbit({ accessKey: null, secretKey: null }));
  expect(mockSockets[0].options.headers.authorization).toBeUndefined();
  connection.close();
});

test('concurrent manager iterators subscribe on their own initial and replacement sockets', async () => {
  const manager = client().wsStream.ticker(['KRW-BTC'], { retryDelayMs: 1 });
  const first = manager[Symbol.asyncIterator]();
  const second = manager[Symbol.asyncIterator]();
  const p1 = first.next();
  const p2 = second.next();
  mockSockets[0].open();
  mockSockets[1].open();
  await settle();
  for (const socket of mockSockets) {
    expect(socket.sent).toHaveLength(1);
    socket.emit('message', Buffer.from('{"type":"ticker","code":"KRW-BTC"}'), false);
  }
  expect((await p1).value.code).toBe('KRW-BTC');
  expect((await p2).value.code).toBe('KRW-BTC');
  mockSockets[0].remoteClose(1006);
  const replacement = first.next();
  await jest.advanceTimersByTimeAsync(1);
  mockSockets[2].open();
  expect(mockSockets[2].sent).toHaveLength(1);
  mockSockets[2].emit('message', Buffer.from('{"type":"ticker","code":"KRW-ETH"}'), false);
  expect((await replacement).value.code).toBe('KRW-ETH');
  await first.return(undefined);
  await second.return(undefined);
});

test.each(resources)('%s interrupted flush retains FIFO without emitting an error', (_name, Resource) => {
  const connection = new Resource(client());
  const error = jest.fn();
  onError(connection, error);
  connection.send([{ ticket: 'a' }]);
  connection.send([{ ticket: 'b' }]);
  connection.send([{ ticket: 'c' }]);
  const socket = mockSockets[0];
  socket.onSend = () => {
    socket.readyState = 2;
  };
  socket.open();
  expect(socket.sent).toEqual(['[{"ticket":"a"}]']);
  expect(error).not.toHaveBeenCalled();
  // Replacing a writable socket with a CONNECTING socket gives the tail a new open.
  const replacement = new (socket.constructor as any)();
  connection.socket = replacement;
  connection.send([{ ticket: 'd' }]);
  replacement.open();
  expect(replacement.sent).toEqual(['[{"ticket":"b"}]', '[{"ticket":"c"}]', '[{"ticket":"d"}]']);
  expect(error).not.toHaveBeenCalled();
  connection.close();
});

test.each(resources)(
  '%s actual send failure still reports an error and retains the tail',
  (_name, Resource) => {
    const connection = new Resource(client());
    const error = jest.fn();
    onError(connection, error);
    connection.send([{ ticket: 'a' }]);
    connection.send([{ ticket: 'b' }]);
    mockSockets[0].send = () => {
      throw new Error('send failed');
    };
    mockSockets[0].open();
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]![0].message).toBe('could not send queued data');
    const replacement = new (mockSockets[0].constructor as any)();
    connection.socket = replacement;
    connection.send([{ ticket: 'c' }]);
    replacement.open();
    expect(replacement.sent).toEqual(['[{"ticket":"a"}]', '[{"ticket":"b"}]', '[{"ticket":"c"}]']);
    connection.close();
  },
);

test.each(resources)(
  '%s replacement socket construction failure closes the stream with an error',
  async (_name, Resource) => {
    const connection = new Resource(client(), undefined, {
      reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1 },
    });
    const error = jest.fn();
    const closed = jest.fn();
    onError(connection, error);
    (connection as { on(event: 'close', listener: () => void): unknown }).on('close', closed);
    mockSockets[0].open();
    // A synchronous adapter/auth failure has no new socket or close event.
    jest.spyOn(connection as any, '_createSocket').mockImplementation(() => {
      throw new Error('socket construction failed');
    });
    mockSockets[0].remoteClose(1006);
    await jest.advanceTimersByTimeAsync(1);
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]![0].cause.message).toBe('socket construction failed');
    expect(closed).toHaveBeenCalledTimes(1);
    const iterator = connection.stream();
    expect((await iterator.next()).value.type).toBe('close');
    expect((await iterator.next()).done).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(resources)(
  '%s queued send closing a replacement starts a new retry without a false reconnected event',
  async (_name, Resource) => {
    const connection = new Resource(client(), undefined, {
      reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1 },
    });
    onError(connection, () => {});
    const reconnected = jest.fn();
    (connection as { on(event: 'reconnected', listener: () => void): unknown }).on(
      'reconnected',
      reconnected,
    );
    mockSockets[0].open();
    mockSockets[0].remoteClose(1006);
    connection.send([{ ticket: 'a' }]);
    connection.send([{ ticket: 'b' }]);
    await jest.advanceTimersByTimeAsync(1);
    mockSockets[1].onSend = () => mockSockets[1].remoteClose(1006);
    mockSockets[1].open();
    await settle();
    expect(reconnected).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(mockSockets).toHaveLength(3);
    mockSockets[2].open();
    await settle();
    expect(mockSockets[2].sent).toEqual(['[{"ticket":"b"}]']);
    expect(reconnected).toHaveBeenCalledTimes(1);
    connection.close();
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(resources)(
  '%s generated URL builder preserves ws scheme and merges default query',
  (_name, Resource) => {
    const sdk = new Upbit({
      baseURL: 'ws://127.0.0.1:1234/proxy',
      accessKey: 'mock-access',
      secretKey: 'mock-secret',
      defaultQuery: { region: 'kr', session: 'default' },
    });
    const connection = new Resource(sdk, { session: 'explicit' });
    expect(connection.url.protocol).toBe('ws:');
    expect(connection.url.pathname).toBe(`/proxy/websocket/v1${_name === 'public' ? '' : `/${_name}`}`);
    expect(Object.fromEntries(connection.url.searchParams)).toEqual({ region: 'kr', session: 'explicit' });
    connection.close();
  },
);
