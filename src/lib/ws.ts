import * as WS from 'ws';
import { uuid4 } from '../internal/utils/uuid';
import { createJwtToken } from './jwtAuth';
import { jsonParseFloat } from './jsonParseFloat';
import { buildURL as buildPublicURL } from '../resources/ws-public/internal-base';
import { buildURL as buildPrivateURL } from '../resources/ws-private/internal-base';
import type { ConnectPublicServerEvent } from '../resources/ws-public/ws-public';
import type { ConnectPrivateServerEvent } from '../resources/ws-private/ws-private';
import type { Upbit } from '../client';

export interface WsStreamOptions {
  /** Maximum number of reconnection attempts (default: 5) */
  maxRetries?: number;
  /** Reconnection delay in ms (default: 1000) */
  retryDelayMs?: number;
  /** Callback invoked on disconnection */
  onDisconnect?: (code: number, reason: string) => void;
  /** Callback invoked on successful reconnection */
  onReconnect?: () => void;
}

type PublicSubscriptionType =
  | { type: 'ticker'; codes: string[] }
  | { type: 'trade'; codes: string[] }
  | { type: 'orderbook'; codes: string[] }
  | { type: string; codes: string[] }; // candle.{interval}

type PrivateSubscriptionType = { type: 'myOrder'; codes?: string[] } | { type: 'myAsset' };

type AnySubscriptionType = PublicSubscriptionType | PrivateSubscriptionType;

function buildSubscriptionMessage(types: AnySubscriptionType[]): string {
  const fields: object[] = [{ ticket: uuid4() }];
  for (const t of types) {
    if ('codes' in t && t.codes) {
      fields.push({ type: t.type, codes: t.codes });
    } else {
      fields.push({ type: t.type });
    }
  }
  return JSON.stringify(fields);
}

/**
 * Manages a WebSocket stream as an AsyncIterable.
 *
 * Use with `for await (const event of manager) { ... }`.
 */
export class WsStreamManager implements AsyncIterable<ConnectPublicServerEvent | ConnectPrivateServerEvent> {
  private readonly client: Upbit;
  private readonly types: AnySubscriptionType[];
  private readonly isPrivate: boolean;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;
  private readonly onDisconnect: WsStreamOptions['onDisconnect'];
  private readonly onReconnect: WsStreamOptions['onReconnect'];
  private _currentWs: WS.WebSocket | null = null;

  constructor(client: Upbit, types: AnySubscriptionType[], isPrivate: boolean, opts: WsStreamOptions = {}) {
    this.client = client;
    this.types = types;
    this.isPrivate = isPrivate;
    this.maxRetries = opts.maxRetries ?? 5;
    this.retryDelayMs = opts.retryDelayMs ?? 1000;
    if (opts.onDisconnect) this.onDisconnect = opts.onDisconnect;
    if (opts.onReconnect) this.onReconnect = opts.onReconnect;
  }

  /** Closes the current WebSocket connection. */
  close(): void {
    if (
      this._currentWs &&
      (this._currentWs.readyState === WS.WebSocket.OPEN ||
        this._currentWs.readyState === WS.WebSocket.CONNECTING)
    ) {
      this._currentWs.close(1000, 'close() called');
    }
  }

  [Symbol.asyncIterator](): AsyncGenerator<ConnectPublicServerEvent | ConnectPrivateServerEvent> {
    return this._iterate();
  }

  private async *_iterate(): AsyncGenerator<ConnectPublicServerEvent | ConnectPrivateServerEvent> {
    let retries = 0;

    while (true) {
      const queue: Array<ConnectPublicServerEvent | ConnectPrivateServerEvent> = [];
      let resolve: (() => void) | null = null;
      let reject: ((err: Error) => void) | null = null;
      let done = false;
      let closeCode = 1000;
      let closeReason = '';

      const ws = await this._connect();
      this._currentWs = ws;

      ws.on('message', (data: WS.RawData) => {
        try {
          const parsed = jsonParseFloat(data.toString()) as
            | ConnectPublicServerEvent
            | ConnectPrivateServerEvent;
          queue.push(parsed);
          resolve?.();
          resolve = null;
        } catch {
          // ignore JSON parse errors
        }
      });

      ws.on('close', (code: number, reason: Buffer) => {
        done = true;
        closeCode = code;
        closeReason = reason.toString();
        resolve?.();
        resolve = null;
      });

      ws.on('error', (err: Error) => {
        done = true;
        reject?.(err);
        reject = null;
        resolve?.();
        resolve = null;
      });

      try {
        while (!done || queue.length > 0) {
          if (queue.length === 0) {
            await new Promise<void>((res, rej) => {
              resolve = res;
              reject = rej;
            });
          }
          while (queue.length > 0) {
            yield queue.shift()!;
          }
        }
      } finally {
        this._currentWs = null;
        if (ws.readyState === WS.WebSocket.OPEN || ws.readyState === WS.WebSocket.CONNECTING) {
          ws.close();
        }
      }

      // normal close (1000, 1001) — end the stream
      if (closeCode === 1000 || closeCode === 1001) {
        this.onDisconnect?.(closeCode, closeReason);
        return;
      }

      // attempt reconnect
      this.onDisconnect?.(closeCode, closeReason);

      if (retries >= this.maxRetries) {
        throw new Error(
          `WebSocket disconnected (code=${closeCode}, reason=${closeReason}) after ${retries} retries`,
        );
      }

      retries++;
      await new Promise((r) => setTimeout(r, this.retryDelayMs));
      this.onReconnect?.();
    }
  }

  private async _connect(): Promise<WS.WebSocket> {
    const url = this.isPrivate ? buildPrivateURL(this.client) : buildPublicURL(this.client);

    const headers: Record<string, string> = {};

    if (this.isPrivate) {
      const { accessKey, secretKey } = this.client;
      if (!accessKey || !secretKey) {
        throw new Error('Private WebSocket requires accessKey and secretKey');
      }
      const token = createJwtToken(accessKey, secretKey);
      headers['Authorization'] = `Bearer ${token}`;
    }

    return new Promise<WS.WebSocket>((resolve, reject) => {
      const ws = new WS.WebSocket(url.toString(), { headers });

      const onOpen = () => {
        ws.removeListener('error', onError);
        ws.send(buildSubscriptionMessage(this.types));
        resolve(ws);
      };

      const onError = (err: Error) => {
        ws.removeListener('open', onOpen);
        reject(err);
      };

      ws.once('open', onOpen);
      ws.once('error', onError);
    });
  }
}

/**
 * Convenience API for WebSocket streams.
 *
 * Start a stream with `client.wsStream.ticker(['KRW-BTC'])` and
 * receive events using `for await (const event of ...)`.
 */
export class WsStream {
  constructor(private readonly client: Upbit) {}

  /** Subscribe to the ticker (current price) stream. */
  ticker(codes: string[], opts?: WsStreamOptions): WsStreamManager {
    return new WsStreamManager(this.client, [{ type: 'ticker', codes }], false, opts);
  }

  /** Subscribe to the trade (executed order) stream. */
  trade(codes: string[], opts?: WsStreamOptions): WsStreamManager {
    return new WsStreamManager(this.client, [{ type: 'trade', codes }], false, opts);
  }

  /** Subscribe to the orderbook stream. */
  orderbook(codes: string[], opts?: WsStreamOptions): WsStreamManager {
    return new WsStreamManager(this.client, [{ type: 'orderbook', codes }], false, opts);
  }

  /** Subscribe to the candle stream. */
  candle(codes: string[], opts?: { interval?: string } & WsStreamOptions): WsStreamManager {
    const { interval = '1m', ...streamOpts } = opts ?? {};
    return new WsStreamManager(this.client, [{ type: `candle.${interval}`, codes }], false, streamOpts);
  }

  /** Subscribe to the myOrder (my orders) stream. Requires authentication. */
  myOrder(codes: string[], opts?: WsStreamOptions): WsStreamManager {
    return new WsStreamManager(this.client, [{ type: 'myOrder', codes }], true, opts);
  }

  /** Subscribe to the myAsset (my assets) stream. Requires authentication. */
  myAsset(opts?: WsStreamOptions): WsStreamManager {
    return new WsStreamManager(this.client, [{ type: 'myAsset' }], true, opts);
  }

  /** Subscribe to multiple public streams at once. */
  subscribe(
    opts: {
      ticker?: string[];
      trade?: string[];
      orderbook?: string[];
      candle?: { codes: string[]; interval?: string };
    } & WsStreamOptions,
  ): WsStreamManager {
    const { ticker, trade, orderbook, candle, maxRetries, retryDelayMs, onDisconnect, onReconnect } = opts;
    const types: AnySubscriptionType[] = [];
    if (ticker) types.push({ type: 'ticker', codes: ticker });
    if (trade) types.push({ type: 'trade', codes: trade });
    if (orderbook) types.push({ type: 'orderbook', codes: orderbook });
    if (candle) types.push({ type: `candle.${candle.interval ?? '1m'}`, codes: candle.codes });
    const streamOpts: WsStreamOptions = {};
    if (maxRetries !== undefined) streamOpts.maxRetries = maxRetries;
    if (retryDelayMs !== undefined) streamOpts.retryDelayMs = retryDelayMs;
    if (onDisconnect) streamOpts.onDisconnect = onDisconnect;
    if (onReconnect) streamOpts.onReconnect = onReconnect;
    return new WsStreamManager(this.client, types, false, streamOpts);
  }

  /** Subscribe to multiple private streams at once. Requires authentication. */
  subscribePrivate(
    opts: {
      myOrder?: string[];
      myAsset?: boolean;
    } & WsStreamOptions,
  ): WsStreamManager {
    const { myOrder, myAsset, maxRetries, retryDelayMs, onDisconnect, onReconnect } = opts;
    const types: AnySubscriptionType[] = [];
    if (myOrder) types.push({ type: 'myOrder', codes: myOrder });
    if (myAsset) types.push({ type: 'myAsset' });
    const streamOpts: WsStreamOptions = {};
    if (maxRetries !== undefined) streamOpts.maxRetries = maxRetries;
    if (retryDelayMs !== undefined) streamOpts.retryDelayMs = retryDelayMs;
    if (onDisconnect) streamOpts.onDisconnect = onDisconnect;
    if (onReconnect) streamOpts.onReconnect = onReconnect;
    return new WsStreamManager(this.client, types, true, streamOpts);
  }
}
