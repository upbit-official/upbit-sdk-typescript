
import * as WsPrivateAPI from './ws-private';
import { Upbit } from '../../client';
import { EventEmitter } from '../../core/EventEmitter';
import { UpbitError } from '../../core/error';
import { stringifyQuery } from '../../internal/utils';

import type { ReconnectingEvent } from '../../internal/ws';

export type WsPrivateStreamMessage =
  | { type: 'connecting' | 'open' | 'closing' | 'close' }
  | { type: 'reconnecting'; reconnect: ReconnectingEvent }
  | { type: 'reconnected' }
  | { type: 'message'; message: WsPrivateAPI.ConnectPrivateServerEvent }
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
    close: () => void;
    event: (event: WsPrivateAPI.ConnectPrivateServerEvent) => void;
    error: (error: WebSocketError) => void;
    reconnecting: (event: ReconnectingEvent) => void;
    reconnected: () => void;
  } & {
    [EventType in WsPrivateAPI.ConnectPrivateServerEvent['type']]: (
      event: Extract<WsPrivateAPI.ConnectPrivateServerEvent, { type?: EventType }>,
    ) => unknown;
  }
>;

export abstract class WsPrivateEmitter extends EventEmitter<WebSocketEvents> {
  /**
   * Send an event to the API.
   */
  abstract send(event: WsPrivateAPI.ConnectPrivateClientEvent): void;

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

export function buildURL(client: Upbit, query?: object | null): URL {
  const path = '/websocket/v1/private';
  const baseURL = client.baseURL;
  const url = new URL(baseURL + (baseURL.endsWith('/') ? path.slice(1) : path));
  if (query) {
    url.search = stringifyQuery(query);
  }
  url.protocol = url.protocol === 'http:' ? 'ws:' : 'wss:';
  return url;
}

function safeJSONStringify(value: unknown): string | null {
  try {
    return JSON.stringify(value);
  } catch {
    return null;
  }
}
