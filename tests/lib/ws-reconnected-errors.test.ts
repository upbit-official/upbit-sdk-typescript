import Upbit from '../../src';
import { WsPublicWS } from '../../src/resources/ws-public/ws';
import { WsPrivateWS } from '../../src/resources/ws-private/ws';
import { WsInfoWS } from '../../src/resources/ws-info/ws';

interface TestSocket {
  readyState: number;
  sent: string[];
  deferClose: boolean;
  open(): void;
  remoteClose(code: number, reason?: string): void;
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
      send(data: unknown) {
        this.sent.push(String(data));
      }
      ping() {}
      open() {
        this.readyState = 1;
        this.emit('open');
      }
      remoteClose(code: number, reason = '') {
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
const resources = [
  ['public', WsPublicWS],
  ['private', WsPrivateWS],
  ['info', WsInfoWS],
] as const;
const client = () => new Upbit({ accessKey: 'mock-access', secretKey: 'mock-secret' });
const onReconnected = (
  connection: { on(event: 'reconnected', listener: () => void): unknown },
  listener: () => void,
) => connection.on('reconnected', listener);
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

test.each(resources)(
  '%s waits for physical close when a replacement starts closing before await resumes',
  async (_name, Resource) => {
    const connection = new Resource(client(), undefined, {
      reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1 },
    });
    const callback = jest.fn();
    onReconnected(connection, callback);
    const iterator = connection.stream();
    try {
      await iterator.next();
      mockSockets[0]!.open();
      await iterator.next();
      mockSockets[0]!.remoteClose(1006);
      await iterator.next();
      await jest.advanceTimersByTimeAsync(1);
      const replacement = mockSockets[1]!;
      replacement.open();
      replacement.readyState = 2;
      await settle();
      expect(callback).not.toHaveBeenCalled();
      expect(replacement.listenerCount('close')).toBeGreaterThan(1);
      replacement.remoteClose(1000);
      expect((await iterator.next()).value.type).toBe('close');
      expect((await iterator.next()).done).toBe(true);
      expect(callback).not.toHaveBeenCalled();
      expect(replacement.listenerCount('close')).toBe(1);
      expect(replacement.listenerCount('error')).toBe(1);
      expect(mockSockets).toHaveLength(2);
    } finally {
      await iterator.return?.();
      connection.close();
    }
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(resources)(
  '%s captures an immediate close before await resumes and keeps queued sends for the next OPEN socket',
  async (_name, Resource) => {
    const connection = new Resource(client(), undefined, {
      reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1, maxRetries: 2 },
    });
    const states: number[] = [];
    onReconnected(connection, () => {
      states.push(connection.socket.readyState);
      connection.send([{ ticket: 'resubscribed' }]);
    });
    const iterator = connection.stream();
    try {
      await iterator.next();
      mockSockets[0]!.open();
      await iterator.next();
      mockSockets[0]!.remoteClose(1006);
      await iterator.next();
      await jest.advanceTimersByTimeAsync(1);
      mockSockets[1]!.open();
      mockSockets[1]!.remoteClose(1012);
      connection.send([{ ticket: 'queued' }]);
      await settle();
      expect(states).toEqual([]);
      expect((await iterator.next()).value.type).toBe('reconnecting');
      await jest.advanceTimersByTimeAsync(1);
      mockSockets[2]!.open();
      expect((await iterator.next()).value.type).toBe('reconnected');
      expect(states).toEqual([1]);
      expect(mockSockets[2]!.sent).toEqual(['[{"ticket":"queued"}]', '[{"ticket":"resubscribed"}]']);
      expect(mockSockets[1]!.listenerCount('close')).toBe(0);
      expect(mockSockets[1]!.listenerCount('open')).toBe(0);
    } finally {
      await iterator.return?.();
      connection.close();
    }
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(resources)(
  '%s reconnected listener error reaches the error channel and iterator without retrying',
  async (_name, Resource) => {
    const onReconnecting = jest.fn();
    const connection = new Resource(client(), undefined, {
      reconnect: { onReconnecting, initialDelay: 1, maxDelay: 1 },
    });
    // Capture completion of the engine task, not just its public socket state.
    const retry = jest.spyOn(connection as any, '_reconnect');
    const iterator = connection.stream();
    const errors: Error[] = [];
    const order: string[] = [];
    const original = new Error('resubscribe listener failed');
    onError(connection, (error) => {
      errors.push(error);
      order.push('error');
    });
    const callback = jest.fn(() => {
      order.push('public reconnected');
      connection.send([{ ticket: 'resubscribed' }]);
      throw original;
    });
    onReconnected(connection, callback);
    try {
      expect((await iterator.next()).value.type).toBe('connecting');
      mockSockets[0]!.open();
      expect((await iterator.next()).value.type).toBe('open');
      mockSockets[0]!.remoteClose(1006);
      expect((await iterator.next()).value.type).toBe('reconnecting');
      const task = retry.mock.results[0]!.value as Promise<void>;
      let finished = false;
      void task.then(() => {
        finished = true;
      });
      await jest.advanceTimersByTimeAsync(1);
      connection.send([{ ticket: 'queued during handshake' }]);
      mockSockets[1]!.open();
      await settle();
      expect(errors).toHaveLength(1);
      expect(errors[0]!.message).toBe('reconnected listener threw');
      expect((errors[0] as Error & { cause: unknown }).cause).toBe(original);
      expect(finished).toBe(true);
      const errorEvent = (await iterator.next()).value;
      expect(errorEvent.type).toBe('error');
      if (errorEvent.type !== 'error') throw new Error('missing error event');
      expect(errorEvent.error).toBe(errors[0]);
      expect((await iterator.next()).value.type).toBe('reconnected');
      order.push('internal reconnected');
      expect(order).toEqual(['public reconnected', 'error', 'internal reconnected']);
      expect(mockSockets[1]!.sent).toEqual([
        '[{"ticket":"queued during handshake"}]',
        '[{"ticket":"resubscribed"}]',
      ]);
      await jest.advanceTimersByTimeAsync(100);
      expect(connection.socket.readyState).toBe(1);
      expect(mockSockets).toHaveLength(2);
      expect(onReconnecting).toHaveBeenCalledTimes(1);
      expect(callback).toHaveBeenCalledTimes(1);
    } finally {
      await iterator.return?.();
      connection.close();
    }
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(resources)(
  '%s error listener exceptions still complete internal reconnected delivery',
  async (_name, Resource) => {
    const connection = new Resource(client(), undefined, {
      reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1 },
    });
    const retry = jest.spyOn(connection as any, '_reconnect');
    const iterator = connection.stream();
    const observerError = new Error('error listener failed');
    onReconnected(connection, () => {
      throw new Error('reconnected listener failed');
    });
    onError(connection, () => {
      throw observerError;
    });
    try {
      await iterator.next();
      mockSockets[0]!.open();
      await iterator.next();
      mockSockets[0]!.remoteClose(1006);
      await iterator.next();
      const rejected = expect(retry.mock.results[0]!.value as Promise<void>).rejects.toBe(observerError);
      await jest.advanceTimersByTimeAsync(1);
      mockSockets[1]!.open();
      await rejected;
      expect((await iterator.next()).value.type).toBe('error');
      expect((await iterator.next()).value.type).toBe('reconnected');
      expect(connection.socket.readyState).toBe(1);
      expect(mockSockets).toHaveLength(2);
    } finally {
      await iterator.return?.();
      connection.close();
    }
    expect(jest.getTimerCount()).toBe(0);
  },
);

test.each(resources)(
  '%s close then throw in reconnected waits for physical close and never retries',
  async (name, Resource) => {
    const connection = new Resource(client(), undefined, {
      reconnect: { onReconnecting: () => {}, initialDelay: 1, maxDelay: 1 },
    });
    const retry = jest.spyOn(connection as any, '_reconnect');
    const iterator = connection.stream();
    const errors: Error[] = [];
    onError(connection, (error) => errors.push(error));
    onReconnected(connection, () => {
      connection.close({ code: 1000, reason: 'requested' });
      throw new Error('listener closed the connection');
    });
    try {
      await iterator.next();
      mockSockets[0]!.open();
      await iterator.next();
      mockSockets[0]!.remoteClose(1006);
      await iterator.next();
      await jest.advanceTimersByTimeAsync(1);
      mockSockets[1]!.deferClose = true;
      mockSockets[1]!.open();
      await settle();
      expect(errors).toHaveLength(1);
      await expect(retry.mock.results[0]!.value as Promise<void>).resolves.toBeUndefined();
      expect((await iterator.next()).value.type).toBe('error');
      expect((await iterator.next()).value.type).toBe('reconnected');
      expect(connection.socket.readyState).toBe(2);
      mockSockets[1]!.remoteClose(1006, 'physical close');
      const close = (await iterator.next()).value;
      expect(close).toEqual(
        name === 'info' ? { type: 'close', code: 1006, reason: 'physical close' } : { type: 'close' },
      );
      expect((await iterator.next()).done).toBe(true);
      await jest.advanceTimersByTimeAsync(100);
      expect(mockSockets).toHaveLength(2);
    } finally {
      await iterator.return?.();
      connection.close();
    }
    expect(jest.getTimerCount()).toBe(0);
  },
);
