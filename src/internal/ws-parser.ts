import type { RawWebSocketData } from './ws';
import { jsonParseFloat } from '../lib/jsonParseFloat';
import type { WsListSubscriptionsResponse } from '../lib/ws';

/** Backwards-compatible fallback for extensions to the SIMPLE protocol. */
export interface SimpleWebSocketEvent {
  ty: string;
  [key: string]: unknown;
}

export interface WebSocketAPIErrorMessage {
  error: { name: string; message: string; [key: string]: unknown };
}

/** A valid object without a stream discriminator, such as a status notification. */
export interface WebSocketUntypedMessage {
  type?: undefined;
  ty?: undefined;
  [key: string]: unknown;
}

/** Info streams also forward objects with future or unknown discriminators. */
export interface InfoWebSocketUnknownMessage {
  type?: string;
  ty?: string;
  [key: string]: unknown;
}

export type WebSocketMessage<Event> = Event | WebSocketAPIErrorMessage | WebSocketUntypedMessage;

export interface ParsedWebSocketMessage<Event> {
  events: WebSocketMessage<Event>[];
  controls: WsListSubscriptionsResponse[];
  /** Data and controls in their original frame order. */
  messages: Array<WebSocketMessage<Event> | WsListSubscriptionsResponse>;
}

const INFO_INTEGER_PARAMS = new Set([
  'period',
  'short_period',
  'long_period',
  'fast',
  'slow',
  'signal_period',
  'p',
  'shp',
  'lop',
  'f',
  's',
  'sgp',
]);

/** Preserve decimal tokens while keeping indicator integer parameters numeric. */
export function parseWebSocketValue(data: RawWebSocketData): unknown {
  return jsonParseFloat(toText(data), (key, path, root) => {
    const type = root['type'] ?? root['ty'];
    if (
      path.length === 0 &&
      ['ticker', 'trade', 'myOrder', 'myAsset', 'orderbook'].includes(String(type)) &&
      [
        'trade_timestamp',
        'order_timestamp',
        'asset_timestamp',
        'ttms',
        'otms',
        'asttms',
        'sid',
        'tc',
      ].includes(key)
    )
      return true;
    if (
      type === 'ticker' &&
      path.length === 1 &&
      (path[0] === 'delisting_date' || path[0] === 'dd') &&
      ['year', 'month', 'day'].includes(key)
    )
      return true;
    if (root['method'] === 'LIST_SUBSCRIPTIONS' || root['mthd'] === 'LIST_SUBSCRIPTIONS') {
      return (
        (path.includes('indicators') || path.includes('inds')) &&
        ['params', 'event_params', 'p', 'ep'].includes(path[path.length - 1] ?? '') &&
        (INFO_INTEGER_PARAMS.has(key) || ['threshold', 'multiplier', 'th', 'm', 'mul'].includes(key))
      );
    }
    if (type !== 'indicator' && type !== 'indicator_signal') return false;
    if (path.length !== 1) return false;
    const indicator = root['indicator'] ?? root['ind'];
    if (
      indicator === 'bollinger_bands' &&
      (path[0] === 'params' || path[0] === 'p') &&
      (key === 'multiplier' || key === 'm')
    )
      return true;
    if (
      type === 'indicator_signal' &&
      indicator === 'volume' &&
      (path[0] === 'event_params' || path[0] === 'ep') &&
      (key === 'multiplier' || key === 'mul')
    )
      return true;
    return (
      ((path[0] === 'params' || path[0] === 'p') && INFO_INTEGER_PARAMS.has(key)) ||
      ((path[0] === 'event_params' || path[0] === 'ep') && (key === 'threshold' || key === 'th'))
    );
  });
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isListSubscriptionsResponse(value: unknown): value is WsListSubscriptionsResponse {
  if (!isRecord(value)) return false;
  if (value['method'] === 'LIST_SUBSCRIPTIONS') {
    return (
      typeof value['ticket'] === 'string' &&
      Array.isArray(value['result']) &&
      value['result'].every((item) => isRecord(item) && typeof item['type'] === 'string')
    );
  }
  if (value['mthd'] === 'LIST_SUBSCRIPTIONS') {
    return (
      typeof value['tckt'] === 'string' &&
      Array.isArray(value['rslt']) &&
      value['rslt'].every((item) => isRecord(item) && typeof item['ty'] === 'string')
    );
  }
  return false;
}

export function webSocketEventType(event: unknown): string | undefined {
  if (!isRecord(event)) return undefined;
  if (typeof event['type'] === 'string') return event['type'];
  return typeof event['ty'] === 'string' ? event['ty'] : undefined;
}

export function parseWebSocketMessage<Event>(data: RawWebSocketData): ParsedWebSocketMessage<Event> | null {
  let value: unknown;
  try {
    value = parseWebSocketValue(data);
  } catch {
    return null;
  }
  const values = Array.isArray(value) ? value : [value];
  const events: WebSocketMessage<Event>[] = [];
  const controls: WsListSubscriptionsResponse[] = [];
  const messages: Array<WebSocketMessage<Event> | WsListSubscriptionsResponse> = [];
  for (const item of values) {
    if (!isRecord(item)) continue;
    messages.push(item as WebSocketMessage<Event> | WsListSubscriptionsResponse);
    if (isListSubscriptionsResponse(item)) controls.push(item);
    else events.push(item as WebSocketMessage<Event>);
  }
  return { events, controls, messages };
}

function toText(data: RawWebSocketData): string {
  if (typeof data === 'string') return data;
  if (Array.isArray(data)) return data.map(toText).join('');
  if (ArrayBuffer.isView(data))
    return new TextDecoder().decode(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
  return new TextDecoder().decode(data);
}
