import { isRecord, parseWebSocketValue } from '../../internal/ws-parser';
import {
  streamCompat,
  type StreamCompatHooks,
  LegacyWebSocketIterator,
} from '../../internal/ws-stream-compat';
import { WsInfoEmitter, WsInfoStreamMessage, WebSocketError, buildURL } from './internal-base';
import { InternalEventEmitter } from '../../core/EventEmitter';
import { type WebSocketLike, ReadyState } from '../../internal/ws-adapter';
import {
  SendQueue,
  flattenRawData,
  isRecoverableClose,
  type RawWebSocketData,
  type ReconnectingEvent,
  type ReconnectingOverrides,
} from '../../internal/ws';
import * as WsInfoAPI from './ws-info';
import { Upbit } from '../../client';
import { UpbitError } from '../../core/error';

export interface WsInfoWSReconnectOptions {
  /**
   * Called before each reconnect attempt. Return an object with
   * `parameters` to override query parameters for the next connection.
   */
  onReconnecting(
    event: ReconnectingEvent<Record<string, unknown>>,
  ): ReconnectingOverrides<Record<string, unknown>> | void;

  /**
   * Maximum number of reconnection attempts. Default: 5.
   * Set to 0 to disable reconnection entirely.
   */
  maxRetries?: number;

  /**
   * Initial backoff delay in milliseconds. Default: 500.
   */
  initialDelay?: number;

  /**
   * Maximum backoff delay in milliseconds. Default: 8000.
   */
  maxDelay?: number;
}

export interface WsInfoWSBaseOptions {
  /**
   * Options for automatic reconnection on recoverable close codes.
   * Automatic reconnection is only enabled when this has a non-null value.
   */
  reconnect?: WsInfoWSReconnectOptions | null | undefined;

  /**
   * Maximum size of the outgoing message queue in bytes.
   * Messages queued while the socket is connecting or reconnecting are held
   * in memory up to this limit. Once the limit is reached, new messages are
   * discarded and an `error` event is emitted.
   * Default: unlimited; an explicit limit permits an oversized first item
   */
  maxQueueSize?: number | undefined;
}

export abstract class WsInfoWSBase<TSocket extends WebSocketLike> extends WsInfoEmitter {
  url!: URL;
  private _boundTransport!: TSocket;

  protected get _transport(): TSocket {
    const socket = this._readTransport(this._boundTransport);
    if (socket !== this._boundTransport) this._replaceTransport(socket);
    return this._boundTransport;
  }

  protected set _transport(socket: TSocket) {
    this._boundTransport = socket;
    this._writeTransport(socket);
  }

  /** Keep platform socket fields overridable, including native class fields. */
  protected _readTransport(bound: TSocket): TSocket {
    return bound;
  }

  protected _writeTransport(_socket: TSocket): void {}

  protected _client: Upbit;
  protected _parameters: Record<string, unknown> | null | undefined;
  private _reconnectOptions: WsInfoWSReconnectOptions | null;
  private _sendQueue: SendQueue<WsInfoAPI.ConnectInfoClientEvent>;
  private _isReconnecting: boolean = false;
  private _intentionallyClosed = false;
  private _closeCode: number = 1000;
  private _closeReason: string = 'OK';
  private _lastCloseCode: number = 1000;
  private _lastCloseReason: string = '';

  private _compat: StreamCompatHooks | undefined;
  private _legacyIterator: LegacyWebSocketIterator | undefined;
  private _generation = 0;
  private _socketCleanup: (() => void) | undefined;
  private _cancelDelay: (() => void) | undefined;
  private _cancelOpen: (() => void) | undefined;
  private _permanentlyClosed = false;

  /** Internal adapter identity; the public socket remains a platform socket. */
  get _streamTransport(): TSocket {
    return this._transport;
  }

  _streamLegacy(): AsyncIterableIterator<unknown> {
    if (!this._legacyIterator) throw new UpbitError('Not a legacy stream connection');
    return this._legacyIterator;
  }

  /** Queries and subscription projection use the same primitive, without enqueue/replay. */
  _sendNowRaw(data: RawWebSocketData, expectedSocket: TSocket): void {
    if (
      this._intentionallyClosed ||
      expectedSocket !== this._transport ||
      expectedSocket.readyState !== ReadyState.OPEN
    ) {
      throw new Error('WebSocket connection is not open');
    }
    expectedSocket.send(flattenRawData(data));
  }

  protected _replaceTransport(socket: TSocket): void {
    const previous = this._boundTransport;
    this._cancelOpen?.();
    this._compat?.onPhysicalClose(previous, 1000);
    this._socketCleanup?.();
    this._transport = socket;
    this._bindSocket(socket);
    this._internalEvents._emit('socketSwap', previous, socket);
  }

  private _delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        this._cancelDelay = undefined;
        resolve();
      };
      const timer = setTimeout(finish, ms);
      this._cancelDelay = finish;
    });
  }

  private async _resumeLegacy(code: number, reason: string): Promise<boolean> {
    this._compat!.onDisconnect?.(code, reason);
    if (this._intentionallyClosed) return false;
    // Retry eligibility also includes the budget; it cannot classify clean closure.
    if (!isRecoverableClose(code)) {
      if (code !== 1000) {
        this._onError(
          null,
          `WebSocket disconnected: non-recoverable close code ${code} (reason: ${reason})`,
          undefined,
        );
      }
      this._emitPermanentClose(code, reason);
      return false;
    }
    // The generated loop reports exhaustion even when the retry budget is zero.
    // Resume after buffered frames are consumed, using the generated retry loop.
    await this._reconnect(code);
    // A successful handshake may already be followed by data and a close frame.
    // Keep draining/waiting for physical close; only a terminal signal ends delivery.
    return !this._intentionallyClosed && !this._permanentlyClosed;
  }

  // Necessary to keep the public event interface clean while we manage reconnecting
  private _internalEvents = new InternalEventEmitter<{
    socketSwap: (oldSocket: TSocket, newSocket: TSocket) => void;
    reconnecting: (event: ReconnectingEvent<Record<string, unknown>>) => void;
    reconnected: () => void;
    close: (code: number, reason: string) => void;
  }>();

  constructor(
    client: Upbit,
    parameters?: Record<string, unknown> | undefined,
    options?: WsInfoWSBaseOptions | undefined,
  ) {
    super();
    this._client = client;
    this._parameters = parameters;

    this._reconnectOptions = options?.reconnect ?? null;
    this._compat = (options as typeof options & { [streamCompat]?: StreamCompatHooks })?.[streamCompat];
    if (this._compat) {
      this._legacyIterator = new LegacyWebSocketIterator((code, reason) => this._resumeLegacy(code, reason));
      this._reconnectOptions = {
        onReconnecting: () => {},
        maxRetries: this._compat.maxRetries,
      };
      this.on('error', (error) => {
        const cause = (error as Error & { cause?: unknown }).cause;
        this._legacyIterator!.fail(cause instanceof Error ? cause : error, true);
      });
    }
    this._sendQueue = new SendQueue<WsInfoAPI.ConnectInfoClientEvent>(options?.maxQueueSize ?? Infinity);
  }

  /** Establishes the initial WebSocket connection. */
  protected _connectInitial(): void {
    this.url = buildURL(this._client, this._parameters ?? {});
    this._transport = this._connect();
  }

  /** Creates a platform-specific WebSocket for the given URL and auth headers. */
  protected abstract _createSocket(url: URL, authHeaders: Record<string, string>): TSocket;

  send(event: WsInfoAPI.ConnectInfoClientEvent) {
    if (!this._transport) {
      throw new UpbitError('Internal error: failed to initialize socket. Please report this issue.');
    }

    if (this._isReconnecting || this._transport.readyState === ReadyState.CONNECTING) {
      if (!this._sendQueue.enqueue(event)) {
        this._onError(null, 'send queue is full, message discarded', undefined);
      }
      return;
    }
    if (this._transport.readyState !== ReadyState.OPEN) {
      this._onError(null, 'cannot send on a closed WebSocket', undefined);
      return;
    }
    try {
      this._transport.send(JSON.stringify(event));
    } catch (err) {
      this._onError(null, 'could not send data', err);
    }
  }

  sendRaw(data: RawWebSocketData) {
    if (!this._transport) {
      throw new UpbitError('Internal error: failed to initialize socket. Please report this issue.');
    }

    if (this._isReconnecting || this._transport.readyState === ReadyState.CONNECTING) {
      if (!this._sendQueue.enqueueRaw(data)) {
        this._onError(null, 'send queue is full, message discarded', undefined);
      }
      return;
    }
    if (this._transport.readyState !== ReadyState.OPEN) {
      this._onError(null, 'cannot send on a closed WebSocket', undefined);
      return;
    }
    try {
      this._transport.send(flattenRawData(data));
    } catch (err) {
      this._onError(null, 'could not send data', err);
    }
  }

  close(props?: { code: number; reason: string }) {
    if (!this._transport) {
      throw new UpbitError('Internal error: failed to initialize socket. Please report this issue.');
    }

    if (this._intentionallyClosed) return;
    this._intentionallyClosed = true;
    this._cancelDelay?.();
    this._cancelOpen?.();
    this._closeCode = props?.code ?? 1000;
    this._closeReason = props?.reason ?? 'OK';
    const socket = this._transport;
    this._onSocketClose(socket);
    if (socket.readyState === ReadyState.CLOSED) {
      this._legacyIterator?.closed(this._lastCloseCode, this._lastCloseReason);
      this._emitPermanentClose(this._lastCloseCode, this._lastCloseReason);
      this._socketCleanup?.();
      return;
    }
    try {
      socket.close(this._closeCode, this._closeReason);
      const cleanup = this._socketCleanup;
      if (socket.readyState === ReadyState.CLOSED) cleanup?.();
      else socket.once('close', () => cleanup?.());
    } catch (err) {
      this._onError(null, 'could not close the connection', err);
    }
  }

  /**
   * Returns an async iterator over WebSocket lifecycle and message events,
   * providing an alternative to the event-based `.on()` API.
   * The iterator will exit if the socket closes but exiting the iterator
   * does not close the socket.
   *
   * @example
   * ```ts
   * for await (const event of client.stream()) {
   *   switch (event.type) {
   *     case 'message':
   *       console.log('received:', event.message);
   *       break;
   *     case 'error':
   *       console.error(event.error);
   *       break;
   *     case 'close':
   *       console.log('connection closed');
   *       break;
   *   }
   * }
   * ```
   */
  stream(): AsyncIterableIterator<WsInfoStreamMessage> {
    return this[Symbol.asyncIterator]();
  }

  [Symbol.asyncIterator](): AsyncIterableIterator<WsInfoStreamMessage> {
    if (!this._transport) {
      throw new UpbitError('Internal error: failed to initialize socket. Please report this issue.');
    }

    // Two-queue async iterator: `queue` buffers incoming messages,
    // `resolvers` buffers waiting next() calls. A push wakes the
    // oldest next(); a next() drains the oldest message.
    const queue: WsInfoStreamMessage[] = [];
    const resolvers: (() => void)[] = [];
    let done = false;
    let currentSocket = this._transport;

    const push = (msg: WsInfoStreamMessage) => {
      queue.push(msg);
      resolvers.shift()?.();
    };

    const onEvent = (event: WsInfoAPI.ConnectInfoServerEvent) => {
      push({ type: 'message', message: event });
    };

    // All errors (API + socket) funnel through _onError → 'error' event
    const onEmitterError = (err: WebSocketError) => {
      push({ type: 'error', error: err });
    };

    const onOpen = () => {
      push({ type: 'open' });
    };

    const onReconnecting = (evt: ReconnectingEvent<Record<string, unknown>>) => {
      push({ type: 'reconnecting', reconnect: evt });
    };

    const onReconnected = () => {
      push({ type: 'reconnected' });
    };

    const flushResolvers = () => {
      for (let resolver = resolvers.shift(); resolver; resolver = resolvers.shift()) {
        resolver();
      }
    };

    const onClose = (code: number, reason: string) => {
      push({ type: 'close', code, reason });
      done = true;
      flushResolvers();
      cleanup();
    };

    const onSocketSwap = (oldSocket: TSocket, newSocket: TSocket) => {
      oldSocket.off('open', onOpen);
      newSocket.on('open', onOpen);
      currentSocket = newSocket;
    };

    const cleanup = () => {
      this.off('event', onEvent);
      this.off('error', onEmitterError);
      currentSocket.off('open', onOpen);
      this._internalEvents.off('close', onClose);
      this._internalEvents.off('socketSwap', onSocketSwap);
      this._internalEvents.off('reconnecting', onReconnecting);
      this._internalEvents.off('reconnected', onReconnected);
    };

    this.on('event', onEvent);
    this.on('error', onEmitterError);
    this._transport.on('open', onOpen);
    this._internalEvents.on('close', onClose);
    this._internalEvents.on('socketSwap', onSocketSwap);
    this._internalEvents.on('reconnecting', onReconnecting);
    this._internalEvents.on('reconnected', onReconnected);

    if (this._isReconnecting) {
      // A reconnect is already in flight. The socket may be CLOSED but the
      // instance is still alive. Emit 'reconnecting' so the iterator stays
      // open and receives the upcoming reconnected/message events.
      push({
        type: 'reconnecting',
        reconnect: { attempt: 0, maxAttempts: 0, delay: 0, closeCode: 0, parameters: undefined },
      });
    } else {
      switch (this._transport.readyState) {
        case ReadyState.CONNECTING:
          push({ type: 'connecting' });
          break;
        case ReadyState.OPEN:
          push({ type: 'open' });
          break;
        case ReadyState.CLOSING:
          push({ type: 'closing' });
          break;
        case ReadyState.CLOSED:
          push({ type: 'close', code: this._lastCloseCode, reason: this._lastCloseReason });
          done = true;
          cleanup();
          break;
      }
    }

    const resolve = (res: (value: IteratorResult<WsInfoStreamMessage>) => void) => {
      if (queue.length > 0) {
        res({ value: queue.shift()!, done: false });
      } else if (done) {
        res({ value: undefined, done: true });
      } else {
        return false;
      }
      return true;
    };

    const next = (): Promise<IteratorResult<WsInfoStreamMessage>> =>
      new Promise((res) => {
        if (resolve(res)) return;
        resolvers.push(() => {
          resolve(res);
        });
      });

    return {
      next,
      return: (): Promise<IteratorReturnResult<undefined>> => {
        done = true;
        queue.length = 0;
        cleanup();
        flushResolvers();
        return Promise.resolve({ value: undefined, done: true });
      },
      [Symbol.asyncIterator]() {
        return this;
      },
    };
  }

  private _connect(): TSocket {
    this._compat?.beforeConnect();
    this.url = buildURL(this._client, this._parameters ?? {});
    this._socketCleanup?.();
    const socket = this._createSocket(this.url, this._authHeaders());
    this._transport = socket;
    this._bindSocket(socket);
    return socket;
  }

  private _bindSocket(socket: TSocket): void {
    const generation = ++this._generation;
    const current = () => socket === this._transport && generation === this._generation;
    const onMessage = (data: string | ArrayBuffer | ArrayBufferView) => {
      if (!current() || this._intentionallyClosed) return;
      let event: unknown;
      try {
        event = parseWebSocketValue(data);
      } catch {
        if (!this._compat)
          this._onError(null, 'could not parse WebSocket message', new SyntaxError('Invalid WebSocket JSON'));
        return;
      }
      if (this._compat) {
        const projected = this._compat.projectFrame(event, socket);
        if (projected) this._legacyIterator!.push(projected.frame);
        return;
      }
      this._emit('event', event as WsInfoAPI.ConnectInfoServerEvent);
      if (isRecord(event) && (event['type'] === 'indicator' || event['type'] === 'indicator_signal')) {
        // @ts-ignore The discriminator is checked at runtime; the public union is unchanged.
        this._emit(event['type'], event);
      }
    };
    const onError = (error: Error) => {
      if (!current() || this._intentionallyClosed) return;
      this._onSocketError(socket);
      if (this._compat) {
        this._compat.onTransportError(socket, error);
        if (!this._isReconnecting) this._legacyIterator!.fail(error, !opened);
      } else if (!this._isReconnecting) this._onError(null, error.message, error);
    };
    let opened = false;
    const onOpen = () => {
      if (opened) return;
      if (!current() || this._intentionallyClosed) {
        socket.close(this._closeCode, this._closeReason);
        return;
      }
      opened = true;
      this._onSocketOpen(socket);
      if (this._compat) {
        try {
          this._compat.afterOpen(socket);
        } catch (error) {
          this._legacyIterator!.fail(error instanceof Error ? error : new Error(String(error)), true);
          return;
        }
        if (!current() || this._intentionallyClosed) return;
      }
      this._flushSendQueue();
    };
    const onClose = (code: number, reason: string) => {
      this._onSocketClose(socket);
      if (!current()) return;
      this._lastCloseCode = code;
      this._lastCloseReason = reason;
      if (this._compat) {
        this._compat.onPhysicalClose(socket, code);
        // Failed handshakes belong to the retry loop; an opened replacement is
        // a new disconnection whose buffered data must be consumed before retry.
        if (!this._isReconnecting || opened || this._intentionallyClosed)
          this._legacyIterator!.closed(code, reason);
      } else if (!this._intentionallyClosed && this._canReconnect(code)) {
        void this._reconnect(code);
      } else if (this._intentionallyClosed || !this._isReconnecting) this._emitPermanentClose(code, reason);
    };
    socket.on('message', onMessage);
    socket.on('error', onError);
    socket.on('open', onOpen);
    socket.on('close', onClose);
    this._socketCleanup = () => {
      socket.off('message', onMessage);
      socket.off('error', onError);
      socket.off('open', onOpen);
      socket.off('close', onClose);
      this._onSocketClose(socket);
    };
  }

  protected _onSocketOpen(_socket: TSocket): void {}
  protected _onSocketClose(_socket: TSocket): void {}
  protected _onSocketError(socket: TSocket): void {
    this._onSocketClose(socket);
  }

  // Reconnect is opt-in via onReconnecting so callers can pass
  // state (e.g. session IDs) into the new connection.
  private _canReconnect(code: number): boolean {
    if (this._intentionallyClosed) return false;
    if (!this._reconnectOptions) return false;
    if (this._reconnectOptions.maxRetries === 0) return false;
    if (!this._reconnectOptions.onReconnecting) return false;
    return isRecoverableClose(code);
  }

  private async _reconnect(closeCode: number): Promise<void> {
    if (!this._transport) {
      throw new UpbitError('Internal error: failed to initialize socket. Please report this issue.');
    }

    if (this._isReconnecting || !this._reconnectOptions) return;
    this._isReconnecting = true;

    const maxRetries = this._reconnectOptions.maxRetries ?? 5;
    const initialDelay = this._reconnectOptions.initialDelay ?? 500;
    const maxDelay = this._reconnectOptions.maxDelay ?? 8000;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      if (!this._canReconnect(closeCode)) {
        this._isReconnecting = false;
        if (!this._intentionallyClosed) {
          this._onError(
            null,
            `WebSocket reconnect aborted: non-recoverable close code ${closeCode}`,
            undefined,
          );
        }
        this._emitPermanentClose(
          this._intentionallyClosed ? this._closeCode : closeCode,
          this._intentionallyClosed ? this._closeReason : 'reconnect aborted',
        );
        return;
      }

      const baseDelay = Math.min(initialDelay * Math.pow(2, attempt - 1), maxDelay);
      // Jitter: rand [0.75, 1.0] to spread out connection attempts without over-delaying
      const jitter = 0.75 + Math.random() * 0.25;
      // The public wrapper option denotes a fixed delay; the Resource uses backoff/jitter.
      const actualDelay = this._compat?.retryDelayMs ?? Math.round(baseDelay * jitter);

      let reconnectingEvent: ReconnectingEvent<Record<string, unknown>> = {
        attempt,
        maxAttempts: maxRetries,
        delay: actualDelay,
        closeCode,
        parameters: this._parameters ? { ...this._parameters } : undefined,
      };

      let overrides: ReconnectingOverrides<Record<string, unknown>> | void;
      try {
        overrides = this._reconnectOptions.onReconnecting(reconnectingEvent);
      } catch (err) {
        this._isReconnecting = false;
        this._onError(null, 'onReconnecting callback threw', err);
        this._emitPermanentClose(closeCode, 'onReconnecting callback threw');
        return;
      }

      if (overrides && 'abort' in overrides && overrides.abort) {
        this._isReconnecting = false;
        this._emitPermanentClose(closeCode, 'reconnect aborted by handler');
        return;
      }

      if (overrides && 'parameters' in overrides) {
        this._parameters = overrides.parameters;
        reconnectingEvent = { ...reconnectingEvent, parameters: this._parameters };
      }

      try {
        this._emit('reconnecting', reconnectingEvent);
      } catch (err) {
        this._onError(null, 'onReconnecting callback threw', err);
      }
      this._internalEvents._emit('reconnecting', reconnectingEvent);

      if (!this._canReconnect(closeCode)) {
        this._isReconnecting = false;
        if (!this._intentionallyClosed) {
          this._onError(
            null,
            `WebSocket reconnect aborted: non-recoverable close code ${closeCode}`,
            undefined,
          );
        }
        this._emitPermanentClose(
          this._intentionallyClosed ? this._closeCode : closeCode,
          this._intentionallyClosed ? this._closeReason : 'reconnect aborted',
        );
        return;
      }

      await this._delay(actualDelay);

      if (!this._canReconnect(closeCode)) {
        this._isReconnecting = false;
        if (!this._intentionallyClosed) {
          this._onError(
            null,
            `WebSocket reconnect aborted: non-recoverable close code ${closeCode}`,
            undefined,
          );
        }
        this._emitPermanentClose(
          this._intentionallyClosed ? this._closeCode : closeCode,
          this._intentionallyClosed ? this._closeReason : 'reconnect aborted',
        );
        return;
      }

      if (this._intentionallyClosed) return;
      let closeCodePromise: Promise<number> | undefined;
      let stopObservingClose = () => {};
      let reconnectSocket: TSocket | undefined;
      const oldSocket = this._transport;
      const generation = this._generation;
      try {
        this._compat?.onReconnect?.();
        if (this._intentionallyClosed) return;
        this._transport = this._connect();
        // Registered synchronously after _connect() and before any
        // await so the code is captured even when ws emits 'close'
        // in the same tick as 'error' (e.g. abortHandshake).
        reconnectSocket = this._transport;
        const socket = reconnectSocket;
        closeCodePromise = new Promise<number>((resolve) => {
          const onCloseCode = (code: number) => resolve(code);
          socket.once('close', onCloseCode);
          stopObservingClose = () => socket.off('close', onCloseCode);
        });

        await this._awaitOpen(socket);
        if (this._intentionallyClosed || generation + 1 !== this._generation || socket !== this._transport)
          return;
        if (socket.readyState !== ReadyState.OPEN) {
          // Upgrade and Close can arrive in the same read. An open event alone
          // does not mean the replacement is still available for resubscription.
          if (this._compat) {
            // Legacy consumers must drain replacement frames before resuming
            // from its physical close, with their existing per-disconnect budget.
            this._internalEvents._emit('socketSwap', oldSocket, socket);
            this._isReconnecting = false;
            return;
          }
          closeCode = await closeCodePromise;
          if (this._intentionallyClosed || generation + 1 !== this._generation || socket !== this._transport)
            return;
          if (!this._canReconnect(closeCode)) {
            this._emitPermanentClose(closeCode, this._lastCloseReason);
            return;
          }
          // Retain the current attempt budget for replacements that never
          // become available to the caller.
          continue;
        }
      } catch (error) {
        if (this._intentionallyClosed) return;
        // A constructor/auth failure has no replacement socket to emit close.
        // Report it and finish instead of leaving iterators reconnecting forever.
        if (generation === this._generation) {
          this._isReconnecting = false;
          this._onError(null, 'could not create replacement WebSocket', error);
          this._emitPermanentClose(closeCode, 'could not create replacement WebSocket');
          return;
        }
        if (generation + 1 !== this._generation) return;
        if (closeCodePromise) {
          // ws may emit 'error' before 'close', so await the code
          // rather than reading it synchronously.
          closeCode = await closeCodePromise;
        }
        continue;
      } finally {
        stopObservingClose();
      }

      // The handshake succeeded. Delivery failures must not enter handshake retry.
      this._internalEvents._emit('socketSwap', oldSocket, this._transport);
      this._isReconnecting = false;
      this._flushSendQueue();
      if (
        this._intentionallyClosed ||
        generation + 1 !== this._generation ||
        reconnectSocket !== this._transport ||
        reconnectSocket.readyState !== ReadyState.OPEN
      )
        return;
      try {
        this._emit('reconnected');
      } catch (error) {
        this._onError(null, 'reconnected listener threw', error);
      } finally {
        // Preserve public-before-internal ordering even if an error listener throws.
        this._internalEvents._emit('reconnected');
      }
      return;
    }

    // All retries exhausted — surface an error so consumers can
    // distinguish retry failure from a clean close.
    this._isReconnecting = false;
    this._onError(
      null,
      `WebSocket reconnect failed after ${maxRetries} attempts (close code: ${closeCode})`,
      undefined,
    );
    this._emitPermanentClose(closeCode, `reconnect failed after ${maxRetries} attempts`);
  }

  /**
   * Resolves once the socket is open, rejects if it errors or closes first
   */
  private _awaitOpen(socket: TSocket): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        socket.off('open', onOpen);
        socket.off('error', onError);
        socket.off('close', onFail);
        this._cancelOpen = undefined;
      };
      const onOpen = () => {
        cleanup();
        resolve();
      };
      const onError = (err: Error) => {
        cleanup();
        reject(err);
      };
      const onFail = () => {
        cleanup();
        reject(new Error('socket closed before open'));
      };
      this._cancelOpen = () => {
        cleanup();
        reject(new Error('WebSocket closed'));
      };
      socket.once('open', onOpen);
      socket.once('error', onError);
      socket.once('close', onFail);
    });
  }

  private _flushSendQueue(): void {
    if (!this._transport) {
      throw new UpbitError('Internal error: failed to initialize socket. Please report this issue.');
    }

    const interrupted = Symbol('socket no longer open');
    try {
      this._sendQueue.flush((data) => {
        if (this._transport.readyState !== ReadyState.OPEN) throw interrupted;
        this._transport.send(flattenRawData(data));
      });
    } catch (err) {
      if (err !== interrupted) this._onError(null, 'could not send queued data', err);
    }
  }

  /**
   * Emits the existing public `close` event and the internal
   * `close` event used by the async iterator.
   */
  private _emitPermanentClose(code: number, reason: string): void {
    if (this._permanentlyClosed) return;
    this._permanentlyClosed = true;
    this._isReconnecting = false;
    this._lastCloseCode = code;
    this._lastCloseReason = reason;
    this._sendQueue.drain();
    this._legacyIterator?.closed(code, reason);
    this._internalEvents._emit('close', code, reason);
    this._emit('close', code, reason);
  }

  protected _authHeaders(): Record<string, string> {
    return {};
  }
}
