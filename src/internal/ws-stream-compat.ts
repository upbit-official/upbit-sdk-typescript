import type { WebSocketLike } from './ws-adapter';

/** Internal construction path: installed before the first handshake. */
export const streamCompat = Symbol('wsStream compatibility');

export interface StreamCompatHooks {
  maxRetries: number;
  retryDelayMs: number;
  onDisconnect?: ((code: number, reason: string) => void) | undefined;
  onReconnect?: (() => void) | undefined;
  beforeConnect(): void;
  afterOpen(socket: WebSocketLike): void;
  projectFrame(frame: unknown, socket: WebSocketLike): { frame: unknown } | undefined;
  onPhysicalClose(socket: WebSocketLike, code: number): void;
  onTransportError(socket: WebSocketLike, error: Error): void;
}

/**
 * Buffers projected frames for the legacy iterator. The Resource owns socket,
 * timer, heartbeat and reconnection work.
 */
export class LegacyWebSocketIterator implements AsyncIterableIterator<unknown> {
  private _queue: unknown[] = [];
  private _waiter: (() => void) | undefined;
  private _closed: { code: number; reason: string } | undefined;
  private _failure: Error | undefined;
  private _done = false;

  constructor(private readonly resume: (code: number, reason: string) => Promise<boolean>) {}

  push(frame: unknown): void {
    if (this._done) return;
    this._queue.push(frame);
    this._wake();
  }

  closed(code: number, reason: string): void {
    if (this._done) return;
    this._closed = { code, reason };
    this._wake();
  }

  fail(error: Error, handshake: boolean): void {
    if (this._done) return;
    // Preserve the old generator: a waiting receive rejects, whereas an error
    // while yielding finishes after draining, without inventing a new retry.
    if (handshake || this._waiter) this._failure = error;
    else this._closed = { code: 1000, reason: '' };
    this._wake();
  }

  private _wake(): void {
    const waiter = this._waiter;
    this._waiter = undefined;
    waiter?.();
  }

  async next(): Promise<IteratorResult<unknown>> {
    while (!this._done) {
      if (this._failure) {
        this._done = true;
        throw this._failure;
      }
      if (this._queue.length) return { value: this._queue.shift(), done: false };
      if (this._closed) {
        const { code, reason } = this._closed;
        this._closed = undefined;
        // Drain and consumer resumption are the barrier before retry/delay.
        if (!(await this.resume(code, reason)) && !this._failure) this._done = true;
      } else {
        await new Promise<void>((resolve) => {
          this._waiter = resolve;
        });
      }
    }
    return { value: undefined, done: true };
  }

  return(): Promise<IteratorReturnResult<undefined>> {
    this._done = true;
    this._queue = [];
    this._wake();
    return Promise.resolve({ value: undefined, done: true });
  }

  [Symbol.asyncIterator](): AsyncIterableIterator<unknown> {
    return this;
  }
}
