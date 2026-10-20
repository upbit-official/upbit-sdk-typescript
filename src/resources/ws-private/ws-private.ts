import type { WebSocketMessage } from '../../internal/ws-parser';

import type { WsListSubscriptionsResponse } from '../../lib/ws';

import { APIResource } from '../../core/resource';

import * as WsPrivateAPI from './ws-private';

export class WsPrivate extends APIResource {}

export interface Announcement {
  /**
   * Data type
   */
  type: 'announcement';

  /**
   * Announcement body in Markdown. Included only when include_body is true and may
   * be null for large bodies.
   */
  body?: string | null;

  /**
   * Announcement category
   */
  category?: AnnouncementCategory;

  /**
   * Announcement event type
   */
  event_type?: AnnouncementEventType;

  /**
   * First publication time (KST, ISO 8601)
   */
  first_listed_at?: string;

  /**
   * Latest publication time (KST, ISO 8601)
   */
  listed_at?: string;

  /**
   * Stream type (announcement supports realtime only)
   */
  stream_type?: 'REALTIME';

  /**
   * Timestamp (ms)
   */
  timestamp?: number;

  /**
   * Announcement title
   */
  title?: string;

  /**
   * Announcement detail page URL
   */
  url?: string;

  /**
   * Announcement unique ID
   */
  uuid?: string;
}

/**
 * Announcement category
 */
export type AnnouncementCategory =
  | 'notice'
  | 'trade'
  | 'wallet'
  | 'maintenance'
  | 'digital_asset'
  | 'nft'
  | 'service'
  | 'event'
  | 'note'
  | 'trading'
  | 'airdrop'
  | 'feature'
  | 'disclosure';

export type AnnouncementEventType = 'CREATED' | 'UPDATED';

export interface SimpleAnnouncement {
  /**
   * Data type
   */
  ty: 'announcement';

  /**
   * Announcement body in Markdown. Included only when include_body is true and may
   * be null for large bodies.
   */
  bd?: string | null;

  /**
   * Announcement category
   */
  cat?:
    | 'notice'
    | 'trade'
    | 'wallet'
    | 'maintenance'
    | 'digital_asset'
    | 'nft'
    | 'service'
    | 'event'
    | 'note'
    | 'trading'
    | 'airdrop'
    | 'feature'
    | 'disclosure';

  /**
   * Announcement event type
   */
  et?: 'CREATED' | 'UPDATED';

  /**
   * First publication time (KST, ISO 8601)
   */
  flat?: string;

  /**
   * Latest publication time (KST, ISO 8601)
   */
  lat?: string;

  /**
   * Stream type (announcement supports realtime only)
   */
  st?: 'REALTIME';

  /**
   * Timestamp (ms)
   */
  tms?: number;

  /**
   * Announcement title
   */
  tt?: string;

  /**
   * Announcement unique ID
   */
  uid?: string;

  /**
   * Announcement detail page URL
   */
  url?: string;
}

export interface SimpleMyAsset {
  /**
   * Data type
   */
  ty: 'myAsset';

  /**
   * List of asset entries
   */
  ast?: Array<SimpleMyAsset.Ast>;

  /**
   * Asset timestamp (ms)
   */
  asttms?: number;

  /**
   * Asset unique ID
   */
  astuid?: string;

  /**
   * Stream type (snapshot or realtime)
   */
  st?: 'SNAPSHOT' | 'REALTIME';

  /**
   * Timestamp (ms)
   */
  tms?: number;
}

export namespace SimpleMyAsset {
  /**
   * Asset entry
   */
  export interface Ast {
    /**
     * Available balance
     */
    b?: string;

    /**
     * Currency code (uppercase)
     */
    cu?: string;

    /**
     * Balance locked in open orders
     */
    l?: string;
  }
}

export interface SimpleMyOrder {
  /**
   * Data type
   */
  ty: 'myOrder';

  /**
   * User-defined lookup value. Only provided for orders created after 2024-10-18.
   */
  id?: string | null;

  /**
   * Ask/bid side
   */
  ab?: 'ASK' | 'BID';

  /**
   * Average execution price
   */
  ap?: string;

  /**
   * Market code
   */
  cd?: string;

  /**
   * Executed trade value
   */
  ef?: string;

  /**
   * Executed quantity
   */
  ev?: string;

  /**
   * Whether the executed order is a maker order. Null when state is not trade.
   */
  im?: boolean | null;

  /**
   * Amount locked for this trade
   */
  l?: string;

  /**
   * Order type
   */
  ot?: 'limit' | 'price' | 'market' | 'best';

  /**
   * Order timestamp (ms)
   */
  otms?: number;

  /**
   * Order price. When state=trade, this is the execution price.
   */
  p?: string;

  /**
   * Fee already paid
   */
  pf?: string;

  /**
   * Amount (buy) or quantity (sell) cancelled by self-match prevention
   */
  pl?: string | null;

  /**
   * Order quantity cancelled by self-match prevention
   */
  pv?: string | null;

  /**
   * Remaining fee
   */
  rmf?: string;

  /**
   * Fee reserved for this order
   */
  rsf?: string;

  /**
   * Remaining order quantity after execution
   */
  rv?: string;

  /**
   * Order status
   */
  s?: 'wait' | 'watch' | 'trade' | 'done' | 'cancel' | 'prevented';

  /**
   * Self-match prevention type
   */
  smpt?: 'reduce' | 'cancel_maker' | 'cancel_taker' | null;

  /**
   * Stream type (snapshot or realtime)
   */
  st?: 'SNAPSHOT' | 'REALTIME';

  /**
   * Number of executions for this order
   */
  tc?: number;

  /**
   * Fee incurred on execution. Null when state is not trade.
   */
  tf?: string | null;

  /**
   * IOC/FOK/POST ONLY order condition
   */
  tif?: 'ioc' | 'fok' | 'post_only' | null;

  /**
   * Timestamp (ms)
   */
  tms?: number;

  /**
   * Trade timestamp (ms)
   */
  ttms?: number | null;

  /**
   * Trade unique ID
   */
  tuid?: string | null;

  /**
   * Order unique ID
   */
  uid?: string;

  /**
   * Order quantity. When state=trade, this is the executed quantity.
   */
  v?: string;
}

export type SimplePrivateServerEvent = SimpleAnnouncement | SimpleMyOrder | SimpleMyAsset;

export type ConnectPrivateClientEvent = Array<
  | ConnectPrivateClientEvent.WsTicketField
  | ConnectPrivateClientEvent.WsAnnouncementTypeField
  | ConnectPrivateClientEvent.WsMyOrderTypeField
  | ConnectPrivateClientEvent.WsMyAssetTypeField
  | ConnectPrivateClientEvent.WsFormatField
>;

export namespace ConnectPrivateClientEvent {
  /**
   * Ticket field that identifies the requester
   */
  export interface WsTicketField {
    /**
     * A value that uniquely identifies the requester (UUID recommended)
     */
    ticket: string;
  }

  /**
   * Announcement subscription type field
   */
  export interface WsAnnouncementTypeField {
    type: 'announcement';

    /**
     * Announcement categories to receive. Omit this field to receive announcements
     * from all categories.
     */
    categories?: Array<WsPrivateAPI.AnnouncementCategory>;

    /**
     * Whether to include the announcement body in stream messages
     */
    include_body?: boolean;
  }

  /**
   * Response format specifier field
   */
  export interface WsFormatField {
    /**
     * Response format selector
     */
    format?: 'DEFAULT' | 'SIMPLE' | 'JSON_LIST' | 'SIMPLE_LIST';
  }

  /**
   * Ticket field that identifies the requester
   */
  export interface WsTicketField {
    /**
     * A value that uniquely identifies the requester (UUID recommended)
     */
    ticket: string;
  }

  /**
   * MyOrder subscription type field
   */
  export interface WsMyOrderTypeField {
    type: 'myOrder';

    /**
     * List of market codes. Omit or pass empty array for all markets.
     */
    codes?: Array<string>;
  }

  /**
   * Response format specifier field
   */
  export interface WsFormatField {
    /**
     * Response format selector
     */
    format?: 'DEFAULT' | 'SIMPLE' | 'JSON_LIST' | 'SIMPLE_LIST';
  }

  /**
   * MyAsset subscription type field (codes field is not allowed)
   */
  export interface WsMyAssetTypeField {
    type: 'myAsset';
  }
}

export type ConnectPrivateServerEvent =
  | Announcement
  | ConnectPrivateServerEvent.MyOrder
  | ConnectPrivateServerEvent.MyAsset;

export namespace ConnectPrivateServerEvent {
  /**
   * My order (MyOrder) stream message payload
   */
  export interface MyOrder {
    /**
     * Data type
     */
    type: 'myOrder';

    /**
     * Ask/bid side
     */
    ask_bid?: 'ASK' | 'BID';

    /**
     * Average execution price
     */
    avg_price?: string;

    /**
     * Market code
     */
    code?: string;

    /**
     * Executed trade value
     */
    executed_funds?: string;

    /**
     * Executed quantity
     */
    executed_volume?: string;

    /**
     * User-defined lookup value. Only provided for orders created after 2024-10-18.
     */
    identifier?: string | null;

    /**
     * Whether the executed order is a maker order. Null when state is not trade.
     */
    is_maker?: boolean | null;

    /**
     * Amount locked for this trade
     */
    locked?: string;

    /**
     * Order timestamp (ms)
     */
    order_timestamp?: number;

    /**
     * Order type
     */
    order_type?: 'limit' | 'price' | 'market' | 'best';

    /**
     * Fee already paid
     */
    paid_fee?: string;

    /**
     * Amount (buy) or quantity (sell) cancelled by self-match prevention
     */
    prevented_locked?: string | null;

    /**
     * Order quantity cancelled by self-match prevention
     */
    prevented_volume?: string | null;

    /**
     * Order price. When state=trade, this is the execution price.
     */
    price?: string;

    /**
     * Remaining fee
     */
    remaining_fee?: string;

    /**
     * Remaining order quantity after execution
     */
    remaining_volume?: string;

    /**
     * Fee reserved for this order
     */
    reserved_fee?: string;

    /**
     * Self-match prevention type
     */
    smp_type?: 'reduce' | 'cancel_maker' | 'cancel_taker' | null;

    /**
     * Order status
     */
    state?: 'wait' | 'watch' | 'trade' | 'done' | 'cancel' | 'prevented';

    /**
     * Stream type (snapshot or realtime)
     */
    stream_type?: 'SNAPSHOT' | 'REALTIME';

    /**
     * IOC/FOK/POST ONLY order condition
     */
    time_in_force?: 'ioc' | 'fok' | 'post_only' | null;

    /**
     * Timestamp (ms)
     */
    timestamp?: number;

    /**
     * Fee incurred on execution. Null when state is not trade.
     */
    trade_fee?: string | null;

    /**
     * Trade timestamp (ms)
     */
    trade_timestamp?: number | null;

    /**
     * Trade unique ID
     */
    trade_uuid?: string | null;

    /**
     * Number of executions for this order
     */
    trades_count?: number;

    /**
     * Order unique ID
     */
    uuid?: string;

    /**
     * Order quantity. When state=trade, this is the executed quantity.
     */
    volume?: string;
  }

  /**
   * My asset (MyAsset) stream message payload
   */
  export interface MyAsset {
    /**
     * Data type
     */
    type: 'myAsset';

    /**
     * Asset timestamp (ms)
     */
    asset_timestamp?: number;

    /**
     * Asset unique ID
     */
    asset_uuid?: string;

    /**
     * List of asset entries
     */
    assets?: Array<MyAsset.Asset>;

    /**
     * Stream type (snapshot or realtime)
     */
    stream_type?: 'SNAPSHOT' | 'REALTIME';

    /**
     * Timestamp (ms)
     */
    timestamp?: number;
  }

  export namespace MyAsset {
    /**
     * Asset entry
     */
    export interface Asset {
      /**
       * Available balance
       */
      balance?: string;

      /**
       * Currency code (uppercase)
       */
      currency?: string;

      /**
       * Balance locked in open orders
       */
      locked?: string;
    }
  }
}

export declare namespace WsPrivate {
  export {
    type Announcement as Announcement,
    type AnnouncementCategory as AnnouncementCategory,
    type AnnouncementEventType as AnnouncementEventType,
    type SimpleAnnouncement as SimpleAnnouncement,
    type SimpleMyAsset as SimpleMyAsset,
    type SimpleMyOrder as SimpleMyOrder,
    type SimplePrivateServerEvent as SimplePrivateServerEvent,
    type ConnectPrivateClientEvent as ConnectPrivateClientEvent,
    type ConnectPrivateServerMessage as ConnectPrivateServerMessage,
    type ConnectPrivateServerEvent as ConnectPrivateServerEvent,
  };
}

export type ConnectPrivateServerMessage =
  | WebSocketMessage<ConnectPrivateServerEvent | SimplePrivateServerEvent>
  | WsListSubscriptionsResponse
  | Array<
      WebSocketMessage<ConnectPrivateServerEvent | SimplePrivateServerEvent> | WsListSubscriptionsResponse
    >;
