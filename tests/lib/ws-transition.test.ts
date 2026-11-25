import { SendQueue } from '../../src/internal/ws';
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
      sent: any[] = [];
      pings = 0;
      onSend?: () => void;
      url: string;
      options: any;
      constructor(url: URL, options: any) {
        super();
        this.url = String(url);
        this.options = options;
        mockSockets.push(this);
      }
      send(data: any) {
        this.sent.push(data);
        this.onSend?.();
      }
      ping() {
        this.pings++;
      }
      terminate() {
        this.close(1006);
      }
      open() {
        this.readyState = 1;
        this.emit('open');
      }
      close(code = 1000) {
        this.readyState = 3;
        this.emit('close', code, Buffer.from('reason'));
      }
    },
  };
});

const resourceFactories = [
  ['public', (options: any = {}) => new WsPublicWS(client(), undefined, options)],
  ['private', (options: any = {}) => new WsPrivateWS(client(), undefined, options)],
  ['info', (options: any = {}) => new WsInfoWS(client(), undefined, options)],
] as const;

test.each(resourceFactories)('%s socket facade is the writable native WebSocket', (_name, make) => {
  const resource = make();
  const old = resource.socket;
  expect(old).toBe(mockSockets[0]);
  let observed = 0;
  old.once('pong', () => observed++);
  mockSockets[0].emit('pong');
  expect(observed).toBe(1);
  old.ping();
  expect(mockSockets[0].pings).toBe(1);
  const replacement = new (old.constructor as any)();
  resource.socket = replacement;
  expect(resource.socket).toBe(replacement);
  // socket remains a public data field; the next engine operation adopts it.
  resource.sendRaw('queued on replacement');
  expect(mockSockets[0].listenerCount('message')).toBe(0);
  const events: unknown[] = [];
  (resource as any).on('event', (event: unknown) => events.push(event));
  mockSockets[0].emit('message', Buffer.from('{"status":"stale"}'));
  replacement.emit('message', Buffer.from('{"status":"new"}'), true);
  expect(events).toEqual([{ status: 'new' }]);
  resource.close();
});

test.each(resourceFactories)(
  '%s outgoing queue defaults to unlimited and explicit limits use UTF-8 bytes',
  (_name, make) => {
    let resource = make();
    const errors: unknown[] = [];
    (resource as any).on('error', (error: unknown) => errors.push(error));
    resource.sendRaw('x'.repeat(1_048_577));
    resource.sendRaw('y');
    mockSockets.at(-1).open();
    expect(mockSockets.at(-1).sent).toHaveLength(2);
    expect(errors).toHaveLength(0);
    resource.close();

    resource = make({ maxQueueSize: 2 });
    (resource as any).on('error', (error: unknown) => errors.push(error));
    resource.sendRaw('가'); // oversized first item is permitted, three UTF-8 bytes
    resource.sendRaw('a'); // later overflow is rejected via the existing SDK error channel
    mockSockets.at(-1).open();
    expect(mockSockets.at(-1).sent).toEqual(['가']);
    expect(errors).toHaveLength(1);
    resource.close();
  },
);

test.each(resourceFactories)('%s raw queue snapshots fragmented data before mutation', (_name, make) => {
  const resource = make();
  const a = new Uint8Array([1, 2]);
  const b = new Uint8Array([3]);
  resource.sendRaw([a, b]);
  a[0] = 9;
  b[0] = 8;
  mockSockets[0].open();
  expect(mockSockets[0].sent).toEqual([new Uint8Array([1, 2, 3])]);
  resource.close();
});

test.each(resourceFactories)(
  '%s retains queue tail when the socket closes during flush',
  async (_name, make) => {
    const resource = make({ reconnect: { onReconnecting: () => {}, initialDelay: 100, maxDelay: 100 } });
    (resource as any).on('error', () => {});
    resource.sendRaw('a');
    resource.sendRaw('b');
    resource.sendRaw('c');
    const old = mockSockets[0];
    old.onSend = () => old.close(1006);
    old.open();
    expect(old.sent).toEqual(['a']);
    await jest.advanceTimersByTimeAsync(100);
    const next = mockSockets[1];
    next.open();
    await settle();
    expect(next.sent).toEqual(['b', 'c']);
    resource.close();
    expect(jest.getTimerCount()).toBe(0);
  },
);

test('queue restores older failed tail before messages enqueued during flush', () => {
  const queue = new SendQueue(Infinity);
  queue.enqueueRaw('a');
  queue.enqueueRaw('b');
  expect(() =>
    queue.flush((data) => {
      if (data === 'a') queue.enqueueRaw('c');
      else throw new Error('failed tail');
    }),
  ).toThrow('failed tail');
  expect(queue.drain()).toEqual([
    { type: 'raw', data: 'b' },
    { type: 'raw', data: 'c' },
  ]);
});

test.each(resourceFactories)(
  '%s direct retry policy stays separate from legacy 1001/1008 policy',
  async (_name, make) => {
    const resource = make({ reconnect: { onReconnecting: () => {}, initialDelay: 100, maxDelay: 100 } });
    mockSockets[0].open();
    mockSockets[0].close(1001);
    await jest.advanceTimersByTimeAsync(100);
    expect(mockSockets).toHaveLength(2);
    mockSockets[1].open();
    await settle();
    mockSockets[1].close(1008);
    await jest.advanceTimersByTimeAsync(1000);
    expect(mockSockets).toHaveLength(2);
    resource.close();
  },
);

test('manager close before lazy start creates no socket', async () => {
  const manager = client().wsStream.ticker([]);
  const iterator = manager[Symbol.asyncIterator]();
  manager.close();
  expect(mockSockets).toHaveLength(0);
  await iterator.return(undefined);
  expect((await iterator.next()).done).toBe(true);
  expect(mockSockets).toHaveLength(0);
});

test.each(['return', 'throw'] as const)('%s before lazy start ends only the iterator', async (action) => {
  const manager = client().wsStream.ticker([]);
  const iterator = manager[Symbol.asyncIterator]();
  if (action === 'return') await iterator.return(undefined);
  if (action === 'throw') await expect(iterator.throw(new Error('cancel'))).rejects.toThrow('cancel');
  expect((await iterator.next()).done).toBe(true);
  expect(mockSockets).toHaveLength(0);
});

test.each(['close', 'return', 'throw'] as const)(
  '%s during initial CONNECTING settles receive and cleans listeners',
  async (action) => {
    const manager = client().wsStream.ticker([]);
    const iterator = manager[Symbol.asyncIterator]();
    const pending = iterator.next();
    const socket = mockSockets[0];
    if (action === 'close') manager.close();
    if (action === 'return') await iterator.return(undefined);
    if (action === 'throw') await expect(iterator.throw(new Error('cancel'))).rejects.toThrow('cancel');
    expect((await pending).done).toBe(true);
    socket.open(); // a late open must not project a subscription or recreate a socket
    await jest.advanceTimersByTimeAsync(5000);
    expect(socket.sent).toEqual([]);
    expect(mockSockets).toHaveLength(1);
    expect(socket.listenerCount('message')).toBe(0);
    expect(socket.listenerCount('error')).toBe(0);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(['return', 'throw'] as const)(
  '%s during retry delay cancels the timer and receive',
  async (action) => {
    const manager = client().wsStream.ticker([], { retryDelayMs: 100 });
    const iterator = manager[Symbol.asyncIterator]();
    const pending = iterator.next();
    mockSockets[0].open();
    mockSockets[0].close(1006);
    await settle();
    expect(jest.getTimerCount()).toBe(1);
    if (action === 'return') await iterator.return(undefined);
    else await expect(iterator.throw(new Error('cancel'))).rejects.toThrow('cancel');
    expect((await pending).done).toBe(true);
    await jest.advanceTimersByTimeAsync(5000);
    expect(mockSockets).toHaveLength(1);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(['disconnect', 'reconnect'] as const)(
  'close inside %s callback prevents dialing',
  async (phase) => {
    let manager: ReturnType<Upbit['wsStream']['ticker']>;
    const close = () => manager.close();
    manager = client().wsStream.ticker([], {
      retryDelayMs: 100,
      ...(phase === 'disconnect' ? { onDisconnect: close } : { onReconnect: close }),
    });
    const iterator = manager[Symbol.asyncIterator]();
    const pending = iterator.next();
    mockSockets[0].open();
    mockSockets[0].close(1006);
    await jest.advanceTimersByTimeAsync(100);
    expect((await pending).done).toBe(true);
    expect(mockSockets).toHaveLength(1);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(['disconnect', 'reconnect'] as const)(
  '%s callback exceptions reach the caller without a new handshake',
  async (phase) => {
    const fail = () => {
      throw new Error(`${phase} callback`);
    };
    const manager = client().wsStream.ticker([], {
      retryDelayMs: 100,
      ...(phase === 'disconnect' ? { onDisconnect: fail } : { onReconnect: fail }),
    });
    const iterator = manager[Symbol.asyncIterator]();
    const pending = expect(iterator.next()).rejects.toThrow(`${phase} callback`);
    mockSockets[0].open();
    mockSockets[0].close(1006);
    await jest.advanceTimersByTimeAsync(100);
    await pending;
    expect(mockSockets).toHaveLength(1);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test('wrapper default budget is five generated handshake retries', async () => {
  const manager = client().wsStream.ticker([], { retryDelayMs: 1 });
  const iterator = manager[Symbol.asyncIterator]();
  const pending = expect(iterator.next()).rejects.toThrow('after 5 attempts');
  mockSockets[0].open();
  await settle();
  mockSockets[0].close(1006);
  for (let attempt = 1; attempt <= 5; attempt++) {
    await jest.advanceTimersByTimeAsync(1);
    mockSockets[attempt].emit('error', new Error('handshake failed'));
    mockSockets[attempt].close(1006);
    await settle();
  }
  await pending;
  expect(mockSockets).toHaveLength(6);
  expect(jest.getTimerCount()).toBe(0);
});

test('query is projected during a yield, never queued or replayed, and stale sockets cannot settle it', async () => {
  const manager = client().wsStream.ticker([], { retryDelayMs: 100 });
  const iterator = manager[Symbol.asyncIterator]();
  const first = iterator.next();
  const old = mockSockets[0];
  old.open();
  old.emit('message', Buffer.from('{"status":"UP"}'));
  await first;
  const query = manager.listSubscriptions();
  const queryError = expect(query).rejects.toThrow('disconnected');
  const oldTicket = JSON.parse(old.sent.at(-1))[0].ticket;
  old.close(1006);
  await queryError;
  await jest.advanceTimersByTimeAsync(500);
  expect(mockSockets).toHaveLength(1); // iterator is still yielding
  const next = iterator.next();
  await jest.advanceTimersByTimeAsync(100);
  const socket = mockSockets[1];
  socket.open();
  await settle();
  expect(socket.sent).toHaveLength(1);
  expect(JSON.parse(socket.sent[0])[0].ticket).not.toBe(JSON.parse(old.sent[0])[0].ticket);
  expect(socket.sent[0]).not.toContain('LIST_SUBSCRIPTIONS');
  const replacementQuery = manager.listSubscriptions();
  const ticket = JSON.parse(socket.sent.at(-1))[0].ticket;
  let settled = false;
  void replacementQuery.then(() => {
    settled = true;
  });
  old.emit('message', Buffer.from(JSON.stringify({ method: 'LIST_SUBSCRIPTIONS', result: [], ticket })));
  socket.emit(
    'message',
    Buffer.from(JSON.stringify({ method: 'LIST_SUBSCRIPTIONS', result: [], ticket: oldTicket })),
  );
  await settle();
  expect(settled).toBe(false);
  socket.emit('message', Buffer.from(JSON.stringify({ method: 'LIST_SUBSCRIPTIONS', result: [], ticket })));
  await replacementQuery;
  manager.close();
  expect(((await next).value as any).ticket).toBe(oldTicket);
  await iterator.return(undefined);
  expect(old.listenerCount('message')).toBe(0);
  expect(old.listenerCount('error')).toBe(0);
});

test.each(resourceFactories)(
  '%s direct close during retry delay prevents a replacement',
  async (_name, make) => {
    const resource = make({ reconnect: { onReconnecting: () => {}, initialDelay: 100, maxDelay: 100 } });
    mockSockets[0].open();
    mockSockets[0].close(1006);
    resource.close();
    await jest.advanceTimersByTimeAsync(5000);
    expect(mockSockets).toHaveLength(1);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(resourceFactories)(
  '%s direct close while reconnect CONNECTING cancels open/close waiters',
  async (_name, make) => {
    const resource = make({ reconnect: { onReconnecting: () => {}, initialDelay: 100, maxDelay: 100 } });
    mockSockets[0].open();
    mockSockets[0].close(1006);
    await jest.advanceTimersByTimeAsync(100);
    const socket = mockSockets[1];
    expect(socket.readyState).toBe(0);
    resource.close();
    await settle();
    expect(socket.listenerCount('open')).toBe(0);
    expect(socket.listenerCount('error')).toBe(0);
    expect(socket.listenerCount('close')).toBe(0);
    socket.open();
    await jest.advanceTimersByTimeAsync(5000);
    expect(mockSockets).toHaveLength(2);
    expect(jest.getTimerCount()).toBe(0);
  },
);

test('legacy close during replacement CONNECTING settles and never sends subscription', async () => {
  const manager = client().wsStream.ticker([], { retryDelayMs: 100 });
  const iterator = manager[Symbol.asyncIterator]();
  const pending = iterator.next();
  mockSockets[0].open();
  mockSockets[0].close(1006);
  await jest.advanceTimersByTimeAsync(100);
  const replacement = mockSockets[1];
  manager.close();
  expect((await pending).done).toBe(true);
  replacement.open();
  await jest.advanceTimersByTimeAsync(5000);
  expect(mockSockets).toHaveLength(2);
  expect(replacement.sent).toEqual([]);
  expect(replacement.listenerCount('open')).toBe(0);
  expect(replacement.listenerCount('error')).toBe(0);
});

test('legacy normal closes invoke onDisconnect, while pending transport errors reject immediately', async () => {
  const disconnect = jest.fn();
  let manager = client().wsStream.ticker([], { onDisconnect: disconnect });
  let iterator = manager[Symbol.asyncIterator]();
  let next = iterator.next();
  mockSockets[0].open();
  await settle();
  mockSockets[0].close(1000);
  expect((await next).done).toBe(true);
  expect(disconnect).toHaveBeenCalledWith(1000, 'reason');
  manager = client().wsStream.ticker([], { onDisconnect: disconnect });
  iterator = manager[Symbol.asyncIterator]();
  next = iterator.next();
  const error = expect(next).rejects.toThrow('transport failed');
  mockSockets[1].open();
  await settle();
  mockSockets[1].emit('error', new Error('transport failed'));
  await error;
  await jest.advanceTimersByTimeAsync(5000);
  expect(mockSockets).toHaveLength(2);
  expect(disconnect).toHaveBeenCalledTimes(1);
});

test('Info heartbeat exists only on the Resource and is cleared on error and return', async () => {
  const manager = client().wsStream.indicator([], { timeframe: '5m', indicators: [] });
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  const socket = mockSockets[0];
  socket.open();
  await settle();
  expect(jest.getTimerCount()).toBe(1);
  await jest.advanceTimersByTimeAsync(20_000);
  expect(socket.pings).toBe(1);
  socket.emit('message', Buffer.from('{"status":"UP"}'));
  await next;
  socket.emit('error', new Error('stop heartbeat'));
  expect(jest.getTimerCount()).toBe(0);
  await iterator.return(undefined);
  expect(jest.getTimerCount()).toBe(0);
});

test('private legacy authentication nonce refreshes once per connection with no duplicate subscription', async () => {
  const manager = client().wsStream.myOrder([], { retryDelayMs: 100 });
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  const first = mockSockets[0];
  first.open();
  const initialToken = first.options.headers.authorization.split(' ')[1];
  const initialNonce = JSON.parse(Buffer.from(initialToken.split('.')[1], 'base64url').toString()).nonce;
  first.close(1006);
  await jest.advanceTimersByTimeAsync(100);
  const second = mockSockets[1];
  second.open();
  await settle();
  const token = second.options.headers.authorization.split(' ')[1];
  const nonce = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).nonce;
  expect(nonce).not.toBe(initialNonce);
  expect(first.sent).toHaveLength(1);
  expect(second.sent).toHaveLength(1);
  expect(first.options.headers.authorization).not.toBe(second.options.headers.authorization);
  manager.close();
  await next;
});

test('close from the initial subscription send leaves no heartbeat or future reconnect', async () => {
  const manager = client().wsStream.indicator([], { timeframe: '5m', indicators: [] });
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  const socket = mockSockets[0];
  socket.onSend = () => manager.close();
  socket.open();
  expect((await next).done).toBe(true);
  socket.open();
  await jest.advanceTimersByTimeAsync(60_000);
  expect(socket.sent).toHaveLength(1);
  expect(mockSockets).toHaveLength(1);
  expect(jest.getTimerCount()).toBe(0);
});

test('a physical generation projects its subscription at most once', async () => {
  const manager = client().wsStream.ticker([]);
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  mockSockets[0].open();
  mockSockets[0].open();
  expect(mockSockets[0].sent).toHaveLength(1);
  manager.close();
  await next;
});
const settle = async () => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
const client = () => new Upbit({ accessKey: 'access', secretKey: 'secret' });
beforeEach(() => {
  mockSockets.length = 0;
  jest.useFakeTimers();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test.each([1000])('wrapper terminates normally on %i', async (code) => {
  const manager = client().wsStream.ticker([]);
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  mockSockets[0].open();
  await settle();
  mockSockets[0].close(code);
  expect((await next).done).toBe(true);
  expect(mockSockets).toHaveLength(1);
});

test.each([1002, 1008])('wrapper reports non-recoverable close %i without retrying', async (code) => {
  const onReconnect = jest.fn();
  const manager = client().wsStream.ticker([], { onReconnect });
  const iterator = manager[Symbol.asyncIterator]();
  const rejected = expect(iterator.next()).rejects.toThrow(`non-recoverable close code ${code}`);
  mockSockets[0].open();
  mockSockets[0].close(code);
  await rejected;
  expect(onReconnect).not.toHaveBeenCalled();
  expect(mockSockets).toHaveLength(1);
  expect(jest.getTimerCount()).toBe(0);
});

test.each([1001, 1006, 1012])(
  'wrapper retries %i with fixed delay and callback before new socket',
  async (code) => {
    const order: number[] = [];
    const manager = client().wsStream.ticker([], {
      retryDelayMs: 100,
      onReconnect: () => order.push(mockSockets.length),
    });
    const iterator = manager[Symbol.asyncIterator]();
    const next = iterator.next();
    mockSockets[0].open();
    await settle();
    mockSockets[0].close(code);
    await settle();
    await jest.advanceTimersByTimeAsync(99);
    expect(mockSockets).toHaveLength(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(order).toEqual([1]);
    expect(mockSockets).toHaveLength(2);
    mockSockets[1].open();
    await settle();
    mockSockets[1].emit('message', Buffer.from('{"sequence":1}'), true);
    expect((await next).value).toEqual({ sequence: '1' });
    manager.close();
    await iterator.return(undefined);
  },
);

test('wrapper uses a fresh generated retry budget after each successful connection', async () => {
  const manager = client().wsStream.ticker([], { maxRetries: 1, retryDelayMs: 100 });
  const iterator = manager[Symbol.asyncIterator]();
  const first = iterator.next();
  mockSockets[0].open();
  await settle();
  mockSockets[0].close(1006);
  await jest.advanceTimersByTimeAsync(100);
  mockSockets[1].open();
  await settle();
  mockSockets[1].emit('message', Buffer.from('{"sequence":1}'));
  await first;
  const second = iterator.next();
  mockSockets[1].close(1006);
  await jest.advanceTimersByTimeAsync(100);
  expect(mockSockets).toHaveLength(3);
  mockSockets[2].open();
  await settle();
  mockSockets[2].emit('message', Buffer.from('{"sequence":2}'));
  expect((await second).value).toEqual({ sequence: '2' });
  await iterator.return(undefined);
  expect(jest.getTimerCount()).toBe(0);
});

test('wrapper waits for consumer to resume before starting reconnect delay', async () => {
  const manager = client().wsStream.ticker([], { retryDelayMs: 100 });
  const iterator = manager[Symbol.asyncIterator]();
  const first = iterator.next();
  mockSockets[0].open();
  await settle();
  mockSockets[0].emit('message', Buffer.from('{"status":"UP"}'));
  await first;
  mockSockets[0].close(1006);
  await jest.advanceTimersByTimeAsync(1000);
  expect(mockSockets).toHaveLength(1);
  const next = iterator.next();
  await settle();
  await jest.advanceTimersByTimeAsync(100);
  expect(mockSockets).toHaveLength(2);
  mockSockets[1].open();
  await settle();
  mockSockets[1].close();
  await next;
});

test('wrapper initial handshake errors escape and generated replacement handshake retries recover', async () => {
  let manager = client().wsStream.ticker([], { retryDelayMs: 100 });
  let iterator = manager[Symbol.asyncIterator]();
  const check = expect(iterator.next()).rejects.toThrow('handshake');
  mockSockets[0].emit('error', new Error('handshake'));
  await check;
  expect(mockSockets).toHaveLength(1);
  const reconnect = jest.fn();
  manager = client().wsStream.ticker([], { retryDelayMs: 100, onReconnect: reconnect });
  iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  mockSockets[1].open();
  await settle();
  mockSockets[1].close(1006);
  await jest.advanceTimersByTimeAsync(100);
  mockSockets[2].emit('error', new Error('handshake'));
  mockSockets[2].close(1006);
  await jest.advanceTimersByTimeAsync(100);
  expect(mockSockets).toHaveLength(4);
  mockSockets[3].open();
  mockSockets[3].emit('message', Buffer.from('{"status":"recovered"}'));
  expect((await next).value).toEqual({ status: 'recovered' });
  expect(reconnect).toHaveBeenCalledTimes(2);
  expect(mockSockets[3].sent).toHaveLength(1);
  await iterator.return(undefined);
});

test('explicit close during retry delay prevents any replacement socket', async () => {
  const manager = client().wsStream.ticker([], { retryDelayMs: 100 });
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  mockSockets[0].open();
  await settle();
  mockSockets[0].close(1006);
  await settle();
  manager.close();
  await jest.advanceTimersByTimeAsync(100);
  expect(mockSockets).toHaveLength(1);
  expect((await next).done).toBe(true);
});

test('binary JSON stays an event; malformed wrapper JSON is skipped', async () => {
  const manager = client().wsStream.ticker([]);
  const iterator = manager[Symbol.asyncIterator]();
  const next = iterator.next();
  mockSockets[0].open();
  await settle();
  mockSockets[0].emit('message', Buffer.from('{bad'), true);
  mockSockets[0].emit('message', Buffer.from('{"price":1.2300}'), true);
  expect((await next).value).toEqual({ price: '1.2300' });
  manager.close();
  await iterator.return(undefined);
  const resource = new WsPublicWS(client());
  const events: unknown[] = [];
  resource.on('event', (event) => events.push(event));
  mockSockets[1].emit('message', Buffer.from('{"price":1.2300}'), true);
  expect(events).toEqual([{ price: '1.2300' }]);
  resource.close();
});

test('resource iterator return detaches but socket remains open', async () => {
  const resource = new WsPublicWS(client());
  mockSockets[0].open();
  const iterator = resource.stream();
  await iterator.next();
  await iterator.return?.();
  expect(resource.socket).toBe(mockSockets[0]);
  expect(resource.socket.readyState).toBe(1);
  resource.close();
});

test('generator queue: oversized first item, UTF-8 limit, raw snapshot, FIFO and failed tail', () => {
  let q = new SendQueue(2);
  expect(q.enqueueRaw('가')).toBe(true); // three UTF-8 bytes, empty queue exception
  expect(q.enqueueRaw('a')).toBe(false);
  expect(q.drain()).toEqual([{ type: 'raw', data: '가' }]);
  q = new SendQueue(4);
  const bytes = new Uint8Array([1, 2]);
  expect(q.enqueueRaw(bytes)).toBe(true);
  bytes[0] = 9;
  expect(q.enqueueRaw('ab')).toBe(true);
  expect(q.enqueueRaw('c')).toBe(false);
  const delivered: unknown[] = [];
  expect(() =>
    q.flush((data: unknown) => {
      if (delivered.length === 1) throw new Error('send failed');
      delivered.push(data);
    }),
  ).toThrow('send failed');
  expect(delivered).toEqual([new Uint8Array([1, 2])]);
  expect(q.drain()).toEqual([{ type: 'raw', data: 'ab' }]);
});
