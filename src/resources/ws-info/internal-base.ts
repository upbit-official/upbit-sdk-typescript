import * as WsInfoAPI from './ws-info';
import { Upbit } from '../../client';
import { EventEmitter } from '../../core/EventEmitter';
import { UpbitError } from '../../core/error';
import type { ReconnectingEvent } from '../../internal/ws';

export type WsInfoServerMessage = WsInfoAPI.ConnectInfoServerEvent;

export type WsInfoStreamMessage =
  | { type: 'connecting' | 'open' | 'closing' }
  | { type: 'close'; code: number; reason: string }
  | { type: 'reconnecting'; reconnect: ReconnectingEvent }
  | { type: 'reconnected' }
  | { type: 'message'; message: WsInfoServerMessage }
  | { type: 'error'; error: WebSocketError };

export class WebSocketError extends UpbitError {
  /**
   * The error data that the API sent back in an error event.
   */
  error?: unknown | undefined;

  constructor(message: string, event: unknown | null) {
    super(message);

    this.error = event ?? undefined;
  }
}

type Simplify<T> = { [KeyType in keyof T]: T[KeyType] } & {};

type WebSocketEvents = Simplify<
  {
    event: (event: WsInfoServerMessage) => void;
    error: (error: WebSocketError) => void;
    close: (code: number, reason: string) => void;
    reconnecting: (event: ReconnectingEvent) => void;
    reconnected: () => void;
  } & {
    [EventType in WsInfoAPI.ConnectInfoServerEvent['type']]: (
      event: Extract<WsInfoAPI.ConnectInfoServerEvent, { type?: EventType }>,
    ) => unknown;
  }
>;

export abstract class WsInfoEmitter extends EventEmitter<WebSocketEvents> {
  /**
   * Send an event to the API.
   */
  abstract send(event: WsInfoAPI.ConnectInfoClientEvent): void;

  /**
   * Close the WebSocket connection.
   */
  abstract close(props?: { code: number; reason: string }): void;

  protected _onError(event: null, message: string, cause: any): void;
  protected _onError(event: unknown, message?: string | undefined): void;
  protected _onError(event: unknown | null, message?: string | undefined, cause?: any): void {
    message = message ?? safeJSONStringify(event) ?? 'unknown error';

    if (!this._hasListener('error')) {
      const error = new WebSocketError(
        message +
          `\n\nTo resolve these unhandled rejection errors you should bind an \`error\` callback, e.g. \`ws.on('error', (error) => ...)\` `,
        event,
      );
      // @ts-ignore
      error.cause = cause;
      Promise.reject(error);
      return;
    }

    const error = new WebSocketError(message, event);
    // @ts-ignore
    error.cause = cause;

    this._emit('error', error);
  }
}

export function buildURL(client: Upbit, parameters?: Record<string, unknown> | null): URL {
  const { ...query } = parameters ?? {};
  const endpoint = '/websocket/v1/info';
  const url = new URL(client.buildURL(endpoint, query, undefined));
  url.protocol = url.protocol === 'http:' || url.protocol === 'ws:' ? 'ws:' : 'wss:';
  return url;
}

function safeJSONStringify(value: unknown): string | null {
  try {
    return JSON.stringify(value);
  } catch {
    return null;
  }
}
