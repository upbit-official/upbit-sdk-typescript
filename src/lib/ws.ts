import { type StreamCompatHooks } from '../internal/ws-stream-compat';
import type { NodeWebSocket } from '../internal/ws-adapter-node';
import type { WebSocketHeartbeatOptions } from '../internal/ws-heartbeat';
import * as WS from 'ws';
import { uuid4 } from '../internal/utils/uuid';
import { WsPublicWS, createWsPublicStream } from '../resources/ws-public/ws';
import { WsPrivateWS, createWsPrivateStream } from '../resources/ws-private/ws';
import { WsInfoWS, createWsInfoStream } from '../resources/ws-info/ws';
import type { ConnectPublicServerEvent } from '../resources/ws-public/ws-public';
import type {
  ListSubscriptionsResponse,
  ListSubscriptionsServerResponse,
  SimpleListSubscriptionsResponse,
} from '../resources/ws-public/ws-public';
import type { AnnouncementCategory, ConnectPrivateServerEvent } from '../resources/ws-private/ws-private';
import type { ConnectInfoServerEvent } from '../resources/ws-info/ws-info';
import type { ConnectInfoClientEvent } from '../resources/ws-info/ws-info';
import {
  parseWebSocketValue,
  isListSubscriptionsResponse,
  type InfoWebSocketUnknownMessage,
  type WebSocketMessage,
} from '../internal/ws-parser';
import type { SimpleWebSocketEvent } from '../internal/ws-simple-types';
import type { SimpleWebSocketEvent as ExtensibleSimpleEvent } from '../internal/ws-parser';
import type { Upbit } from '../client';

export interface WsStreamOptions extends WebSocketHeartbeatOptions {
  /** Called after each initial subscription is sent on an open socket; this does not imply server acknowledgement. */
  onReady?: () => void;
  /** Response format (default: DEFAULT). Preserved for queries and reconnects. */
  format?: WsStreamFormat;
  /** Maximum attempts per recoverable disconnection (default: 5). */
  maxRetries?: number;
  /** Reconnection delay in ms (default: 1000) */
  retryDelayMs?: number;
  /** Called after buffered frames are consumed, including normal closure. */
  onDisconnect?: (code: number, reason: string) => void;
  /** Callback invoked immediately before dialing a replacement connection */
  onReconnect?: () => void;
}

export type WsStreamFormat = 'DEFAULT' | 'SIMPLE' | 'JSON_LIST' | 'SIMPLE_LIST';

export enum WsEndpoint {
  Public = 'public',
  Private = 'private',
  Info = 'info',
}

function requiresAuth(endpoint: WsEndpoint): boolean {
  return endpoint !== WsEndpoint.Public;
}

export type WsDefaultListSubscriptionsResponse = ListSubscriptionsResponse;

export type WsSimpleListSubscriptionsResponse = SimpleListSubscriptionsResponse;

export type WsListSubscriptionsResponse = ListSubscriptionsServerResponse;

export interface WsAnnouncementOptions extends WsStreamOptions {
  /** Response format (default: DEFAULT). */
  format?: WsStreamFormat;
  /** Announcement categories to receive. Omit to receive all categories. */
  categories?: AnnouncementCategory[];
  /** Whether to include the announcement body in stream messages. */
  includeBody?: boolean;
}

export type WsIndicatorSubscription = Omit<Extract<InfoSubscription, { type: 'indicator' }>, 'type'>;

export interface WsIndicatorOptions extends Omit<WsIndicatorSubscription, 'codes'>, WsStreamOptions {
  format?: WsStreamFormat;
}

export type WsIndicatorSignalSubscription = Omit<
  Extract<InfoSubscription, { type: 'indicator_signal' }>,
  'type'
>;
export interface WsIndicatorSignalOptions
  extends Omit<WsIndicatorSignalSubscription, 'codes'>,
    WsStreamOptions {
  format?: WsStreamFormat;
}

type PublicSubscriptionType =
  | { type: 'ticker'; codes: string[] }
  | { type: 'trade'; codes: string[] }
  | { type: 'orderbook'; codes: string[] }
  | { type: string; codes: string[] }; // candle.{interval}

type AnnouncementSubscriptionType = {
  type: 'announcement';
  categories?: AnnouncementCategory[];
  include_body?: boolean;
};

type PrivateSubscriptionType =
  | AnnouncementSubscriptionType
  | { type: 'myOrder'; codes?: string[] }
  | { type: 'myAsset' };

export type InfoSubscription = Extract<
  ConnectInfoClientEvent[number],
  { type: 'indicator' | 'indicator_signal' }
>;

type AnySubscriptionType = PublicSubscriptionType | PrivateSubscriptionType | InfoSubscription;
type WsServerEvent =
  | ConnectPublicServerEvent
  | ConnectPrivateServerEvent
  | ConnectInfoServerEvent
  | InfoWebSocketUnknownMessage;
export type WsSimpleEvent = SimpleWebSocketEvent;
export type WsStreamEvent =
  | WebSocketMessage<WsServerEvent | WsSimpleEvent | ExtensibleSimpleEvent>
  | WsListSubscriptionsResponse
  | Array<
      WebSocketMessage<WsServerEvent | WsSimpleEvent | ExtensibleSimpleEvent> | WsListSubscriptionsResponse
    >;

type PublicEvent<Type extends ConnectPublicServerEvent['type']> = Extract<
  ConnectPublicServerEvent,
  { type: Type }
>;
type CandleEvent = Exclude<ConnectPublicServerEvent, PublicEvent<'ticker' | 'trade' | 'orderbook'>>;
type PrivateEvent<Type extends ConnectPrivateServerEvent['type']> = Extract<
  ConnectPrivateServerEvent,
  { type: Type }
>;
type InfoEvent<Type extends ConnectInfoServerEvent['type']> = Extract<ConnectInfoServerEvent, { type: Type }>;

export function buildSubscriptionMessage(types: AnySubscriptionType[], format?: WsStreamFormat): string {
  const fields: object[] = [{ ticket: uuid4() }];
  for (const t of types) {
    fields.push(t);
  }
  if (format !== undefined) fields.push({ format });
  return JSON.stringify(fields);
}

export function buildListSubscriptionsMessage(format?: WsStreamFormat): string {
  const fields: object[] = [{ ticket: uuid4() }, { method: 'LIST_SUBSCRIPTIONS' }];
  if (format !== undefined) fields.push({ format });
  return JSON.stringify(fields);
}

export function parseWsMessage(data: string): unknown {
  return parseWebSocketValue(data);
}

function buildAnnouncementSubscription(
  categories?: AnnouncementCategory[],
  includeBody?: boolean,
): AnnouncementSubscriptionType {
  const subscription: AnnouncementSubscriptionType = { type: 'announcement' };
  if (categories !== undefined) subscription.categories = categories;
  if (includeBody !== undefined) subscription.include_body = includeBody;
  return subscription;
}

/**
 * Manages a WebSocket stream as an AsyncIterable.
 *
 * Use with `for await (const event of manager) { ... }`.
 * @deprecated Will be removed in 2.x. Use WsPublicWS from
 * `@upbit-official/upbit-sdk/resources/ws-public/ws`, WsPrivateWS from
 * `@upbit-official/upbit-sdk/resources/ws-private/ws`, or WsInfoWS from
 * `@upbit-official/upbit-sdk/resources/ws-info/ws`.
 * Resource reconnection is opt-in; resend subscriptions after `reconnected`.
 */
export class WsStreamManager<Event = ConnectPublicServerEvent | ConnectPrivateServerEvent>
  implements AsyncIterable<Event>
{
  private readonly client: Upbit;
  private readonly types: AnySubscriptionType[];
  private readonly endpoint: WsEndpoint;
  private readonly format: WsStreamFormat | undefined;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;
  private readonly onDisconnect: WsStreamOptions['onDisconnect'];
  private readonly onReconnect: WsStreamOptions['onReconnect'];
  private readonly onReady: WsStreamOptions['onReady'];
  private readonly heartbeat: WebSocketHeartbeatOptions;
  private _connection: WsPublicWS | WsPrivateWS | WsInfoWS | undefined;
  private _pendingListSubscriptions:
    | {
        resolve: (value: WsListSubscriptionsResponse) => void;
        reject: (reason: Error) => void;
        timer: ReturnType<typeof setTimeout>;
        socket: WS.WebSocket;
        ticket: string;
      }
    | undefined;

  constructor(
    client: Upbit,
    types: AnySubscriptionType[],
    privateConnection: boolean,
    opts?: WsStreamOptions & { format?: WsStreamFormat },
  );
  constructor(
    client: Upbit,
    types: AnySubscriptionType[],
    endpoint: WsEndpoint,
    opts?: WsStreamOptions & { format?: WsStreamFormat },
  );
  constructor(
    client: Upbit,
    types: AnySubscriptionType[],
    endpoint: WsEndpoint | boolean,
    opts: WsStreamOptions & { format?: WsStreamFormat } = {},
  ) {
    this.client = client;
    this.types = types;
    this.endpoint =
      typeof endpoint === 'boolean' ?
        endpoint ? WsEndpoint.Private
        : WsEndpoint.Public
      : endpoint;
    this.format = opts.format;
    this.maxRetries = opts.maxRetries ?? 5;
    this.retryDelayMs = opts.retryDelayMs ?? 1000;
    this.onReady = opts.onReady;
    this.heartbeat = { pingInterval: opts.pingInterval, pingTimeout: opts.pingTimeout };
    if (opts.onDisconnect) this.onDisconnect = opts.onDisconnect;
    if (opts.onReconnect) this.onReconnect = opts.onReconnect;
  }

  /**
   * Returns subscriptions for this stream's currently open connection.
   * Start consuming the iterator before calling; calls before connection reject.
   * The response format is unchanged. Responses are matched by request ticket.
   */
  listSubscriptions(timeoutMs = 5000): Promise<WsListSubscriptionsResponse> {
    const connection = this._connection;
    const ws = connection?.socket;
    if (!ws || ws.readyState !== WS.WebSocket.OPEN) {
      return Promise.reject(new Error('WebSocket connection is not open'));
    }
    if (this._pendingListSubscriptions) {
      return Promise.reject(new Error('LIST_SUBSCRIPTIONS request is already pending'));
    }
    return new Promise((resolve, reject) => {
      const message = buildListSubscriptionsMessage(this.format);
      const ticket: string = JSON.parse(message)[0].ticket;
      const timer = setTimeout(() => {
        if (this._pendingListSubscriptions?.ticket === ticket) {
          this._settlePendingListSubscriptions(
            ws,
            new Error('LIST_SUBSCRIPTIONS response not received within timeout'),
          );
        }
      }, timeoutMs);
      this._pendingListSubscriptions = { resolve, reject, timer, socket: ws, ticket };
      try {
        connection!._sendNowRaw(message, connection!._streamTransport);
      } catch (error) {
        this._settlePendingListSubscriptions(ws, error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  /** Closes the current connection, including an initial handshake or retry wait. */
  close(): void {
    const connection = this._connection;
    if (!connection) return;
    this._settlePendingListSubscriptions(connection.socket, new Error('WebSocket closed'));
    connection.close({ code: 1000, reason: 'close() called' });
  }

  [Symbol.asyncIterator](): AsyncGenerator<Event> {
    const iterator = this._iterate();
    const finish = iterator.return.bind(iterator);
    iterator.return = (value) => {
      if (this._connection)
        this._settlePendingListSubscriptions(this._connection.socket, new Error('WebSocket iterator ended'));
      this.close();
      return finish(value);
    };
    const fail = iterator.throw.bind(iterator);
    iterator.throw = (error) => {
      this.close();
      return fail(error);
    };
    return iterator;
  }

  private async *_iterate(): AsyncGenerator<Event> {
    const hooks: StreamCompatHooks = {
      maxRetries: this.maxRetries,
      retryDelayMs: this.retryDelayMs,
      onDisconnect: this.onDisconnect,
      onReconnect: this.onReconnect,
      beforeConnect: () => {
        if (requiresAuth(this.endpoint) && (!this.client.accessKey || !this.client.secretKey)) {
          throw new Error(`${this.endpoint} WebSocket requires accessKey and secretKey`);
        }
      },
      afterOpen: (transport) => {
        connection._sendNowRaw(buildSubscriptionMessage(this.types, this.format), transport as NodeWebSocket);
        if (transport.readyState === WS.WebSocket.OPEN) this.onReady?.();
      },
      projectFrame: (frame, transport) => {
        const ws = (transport as NodeWebSocket).platformSocket;
        const items = Array.isArray(frame) ? frame : [frame];
        const remaining = items.filter((item) => {
          if (!isListSubscriptionsResponse(item)) return true;
          return !this._settlePendingListSubscriptions(ws, item);
        });
        if (!remaining.length && !(Array.isArray(frame) && frame.length === 0)) return undefined;
        return { frame: Array.isArray(frame) ? remaining : remaining[0] };
      },
      onPhysicalClose: (transport, code) => {
        this._settlePendingListSubscriptions(
          (transport as NodeWebSocket).platformSocket,
          new Error(`WebSocket disconnected (code=${code})`),
        );
      },
      onTransportError: (transport, error) => {
        this._settlePendingListSubscriptions((transport as NodeWebSocket).platformSocket, error);
      },
    };
    const connection =
      this.endpoint === WsEndpoint.Info ? createWsInfoStream(this.client, hooks, this.heartbeat)
      : this.endpoint === WsEndpoint.Private ? createWsPrivateStream(this.client, hooks, this.heartbeat)
      : createWsPublicStream(this.client, hooks, this.heartbeat);
    this._connection = connection;
    const events = connection._streamLegacy();
    try {
      for await (const event of events) yield event as Event;
    } finally {
      this._settlePendingListSubscriptions(connection.socket, new Error('WebSocket iterator ended'));
      connection.close();
      await events.return?.();
      if (this._connection === connection) this._connection = undefined;
    }
  }

  private _settlePendingListSubscriptions(
    ws: WS.WebSocket,
    result: Error | WsListSubscriptionsResponse,
  ): boolean {
    const pending = this._pendingListSubscriptions;
    if (!pending || pending.socket !== ws) return false;
    if (!(result instanceof Error)) {
      const ticket = 'ticket' in result ? result.ticket : result.tckt;
      if (pending.ticket !== ticket) return false;
    }
    this._pendingListSubscriptions = undefined;
    clearTimeout(pending.timer);
    if (result instanceof Error) pending.reject(result);
    else pending.resolve(result);
    return true;
  }
}

/**
 * Convenience API for WebSocket streams.
 *
 * Start a stream with `client.wsStream.ticker(['KRW-BTC'])` and
 * receive events using `for await (const event of ...)`.
 * @deprecated Will be removed in 2.x. Use WsPublicWS from
 * `@upbit-official/upbit-sdk/resources/ws-public/ws`, WsPrivateWS from
 * `@upbit-official/upbit-sdk/resources/ws-private/ws`, or WsInfoWS from
 * `@upbit-official/upbit-sdk/resources/ws-info/ws`.
 * Resource reconnection is opt-in; resend subscriptions after `reconnected`.
 */
export class WsStream {
  constructor(private readonly client: Upbit) {}

  /**
   * Subscribe to the ticker (current price) stream.
   * @deprecated Will be removed in 2.x. Use WsPublicWS from
   * `@upbit-official/upbit-sdk/resources/ws-public/ws`.
   */
  ticker(codes: string[], opts?: WsStreamOptions): WsStreamManager<PublicEvent<'ticker'>> {
    return new WsStreamManager(this.client, [{ type: 'ticker', codes }], WsEndpoint.Public, opts);
  }

  /**
   * Subscribe to the trade (executed order) stream.
   * @deprecated Will be removed in 2.x. Use WsPublicWS from
   * `@upbit-official/upbit-sdk/resources/ws-public/ws`.
   */
  trade(codes: string[], opts?: WsStreamOptions): WsStreamManager<PublicEvent<'trade'>> {
    return new WsStreamManager(this.client, [{ type: 'trade', codes }], WsEndpoint.Public, opts);
  }

  /**
   * Subscribe to the orderbook stream.
   * @deprecated Will be removed in 2.x. Use WsPublicWS from
   * `@upbit-official/upbit-sdk/resources/ws-public/ws`.
   */
  orderbook(codes: string[], opts?: WsStreamOptions): WsStreamManager<PublicEvent<'orderbook'>> {
    return new WsStreamManager(this.client, [{ type: 'orderbook', codes }], WsEndpoint.Public, opts);
  }

  /**
   * Subscribe to the candle stream.
   * @deprecated Will be removed in 2.x. Use WsPublicWS from
   * `@upbit-official/upbit-sdk/resources/ws-public/ws`.
   */
  candle(codes: string[], opts?: { interval?: string } & WsStreamOptions): WsStreamManager<CandleEvent> {
    const { interval = '1m', ...streamOpts } = opts ?? {};
    return new WsStreamManager(
      this.client,
      [{ type: `candle.${interval}`, codes }],
      WsEndpoint.Public,
      streamOpts,
    );
  }

  /**
   * Subscribe to the myOrder (my orders) stream. Requires authentication.
   * @deprecated Will be removed in 2.x. Use WsPrivateWS from
   * `@upbit-official/upbit-sdk/resources/ws-private/ws`.
   */
  myOrder(codes: string[], opts?: WsStreamOptions): WsStreamManager<PrivateEvent<'myOrder'>> {
    return new WsStreamManager(this.client, [{ type: 'myOrder', codes }], WsEndpoint.Private, opts);
  }

  /**
   * Subscribe to the myAsset (my assets) stream. Requires authentication.
   * @deprecated Will be removed in 2.x. Use WsPrivateWS from
   * `@upbit-official/upbit-sdk/resources/ws-private/ws`.
   */
  myAsset(opts?: WsStreamOptions): WsStreamManager<PrivateEvent<'myAsset'>> {
    return new WsStreamManager(this.client, [{ type: 'myAsset' }], WsEndpoint.Private, opts);
  }

  /**
   * Subscribe to the announcement stream. Requires authentication.
   * @deprecated Will be removed in 2.x. Use WsPrivateWS from
   * `@upbit-official/upbit-sdk/resources/ws-private/ws`.
   */
  announcement(opts?: WsAnnouncementOptions): WsStreamManager<PrivateEvent<'announcement'>> {
    const { categories, includeBody, ...streamOpts } = opts ?? {};
    return new WsStreamManager(
      this.client,
      [buildAnnouncementSubscription(categories, includeBody)],
      WsEndpoint.Private,
      streamOpts,
    );
  }

  /**
   * Subscribe to calculated indicator values. Requires authentication.
   * @deprecated Will be removed in 2.x. Use WsInfoWS from
   * `@upbit-official/upbit-sdk/resources/ws-info/ws`.
   */
  indicator(codes: string[], opts: WsIndicatorOptions): WsStreamManager<InfoEvent<'indicator'>> {
    const { timeframe, indicators, format = 'DEFAULT', ...streamOpts } = opts;
    const subscription: InfoSubscription = { type: 'indicator', codes, timeframe, indicators };
    return new WsStreamManager(this.client, [subscription], WsEndpoint.Info, { ...streamOpts, format });
  }

  /**
   * Subscribe to technical indicator condition transitions. Requires authentication.
   * @deprecated Will be removed in 2.x. Use WsInfoWS from
   * `@upbit-official/upbit-sdk/resources/ws-info/ws`.
   */
  indicatorSignal(
    codes: string[],
    opts: WsIndicatorSignalOptions,
  ): WsStreamManager<InfoEvent<'indicator_signal'>> {
    const { timeframe, indicators, format = 'DEFAULT', ...streamOpts } = opts;
    const subscription: InfoSubscription = { type: 'indicator_signal', codes, timeframe, indicators };
    return new WsStreamManager(this.client, [subscription], WsEndpoint.Info, { ...streamOpts, format });
  }

  /**
   * Subscribe to multiple public streams at once.
   * @deprecated Will be removed in 2.x. Use WsPublicWS from
   * `@upbit-official/upbit-sdk/resources/ws-public/ws`.
   */
  subscribe(
    opts: {
      ticker?: string[];
      trade?: string[];
      orderbook?: string[];
      candle?: { codes: string[]; interval?: string };
    } & WsStreamOptions,
  ): WsStreamManager<ConnectPublicServerEvent> {
    const { ticker, trade, orderbook, candle, ...streamOpts } = opts;
    const types: AnySubscriptionType[] = [];
    if (ticker) types.push({ type: 'ticker', codes: ticker });
    if (trade) types.push({ type: 'trade', codes: trade });
    if (orderbook) types.push({ type: 'orderbook', codes: orderbook });
    if (candle) types.push({ type: `candle.${candle.interval ?? '1m'}`, codes: candle.codes });
    return new WsStreamManager(this.client, types, WsEndpoint.Public, streamOpts);
  }

  /**
   * Subscribe to multiple private streams at once. Requires authentication.
   * @deprecated Will be removed in 2.x. Use WsPrivateWS from
   * `@upbit-official/upbit-sdk/resources/ws-private/ws`.
   */
  subscribePrivate(
    opts: {
      announcement?: boolean | Pick<WsAnnouncementOptions, 'categories' | 'includeBody'>;
      myOrder?: string[];
      myAsset?: boolean;
    } & WsStreamOptions,
  ): WsStreamManager<ConnectPrivateServerEvent> {
    const { announcement, myOrder, myAsset, ...streamOpts } = opts;
    const types: AnySubscriptionType[] = [];
    if (announcement) {
      types.push(
        buildAnnouncementSubscription(
          announcement === true ? undefined : announcement.categories,
          announcement === true ? undefined : announcement.includeBody,
        ),
      );
    }
    if (myOrder) types.push({ type: 'myOrder', codes: myOrder });
    if (myAsset) types.push({ type: 'myAsset' });
    return new WsStreamManager(this.client, types, WsEndpoint.Private, streamOpts);
  }

  /**
   * Subscribe to multiple info streams at once. Requires authentication.
   * @deprecated Will be removed in 2.x. Use WsInfoWS from
   * `@upbit-official/upbit-sdk/resources/ws-info/ws`.
   */
  subscribeInfo(
    opts: {
      indicator?: WsIndicatorSubscription | WsIndicatorSubscription[];
      indicatorSignal?: WsIndicatorSignalSubscription | WsIndicatorSignalSubscription[];
    } & WsStreamOptions,
  ): WsStreamManager<ConnectInfoServerEvent> {
    const { indicator, indicatorSignal, ...streamOpts } = opts;
    const subscriptions: InfoSubscription[] = [
      ...(indicator ?
        Array.isArray(indicator) ?
          indicator
        : [indicator]
      : []
      ).map((item): InfoSubscription => ({ ...item, type: 'indicator' })),
      ...(indicatorSignal ?
        Array.isArray(indicatorSignal) ?
          indicatorSignal
        : [indicatorSignal]
      : []
      ).map((item): InfoSubscription => ({ ...item, type: 'indicator_signal' })),
    ];
    if (subscriptions.length === 0) {
      throw new Error('At least one subscription type must be specified');
    }
    return new WsStreamManager(this.client, subscriptions, WsEndpoint.Info, streamOpts);
  }
}
