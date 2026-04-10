
import { APIResource } from '../../core/resource';

export class WsPrivate extends APIResource {}

/**
 * WebSocket private client event — subscription request sent to server (JWT
 * required)
 */
export type ConnectPrivateClientEvent =
  | Array<
      | ConnectPrivateClientEvent.WsTicketField
      | ConnectPrivateClientEvent.WsMyOrderTypeField
      | ConnectPrivateClientEvent.WsFormatField
    >
  | Array<
      | ConnectPrivateClientEvent.WsTicketField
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

/**
 * WebSocket private server event — stream message received from server (JWT
 * required)
 */
export type ConnectPrivateServerEvent = ConnectPrivateServerEvent.MyOrder | ConnectPrivateServerEvent.MyAsset;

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
    type ConnectPrivateClientEvent as ConnectPrivateClientEvent,
    type ConnectPrivateServerEvent as ConnectPrivateServerEvent,
  };
}
