import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import { RequestOptions } from '../internal/request-options';

export class Trades extends APIResource {
  /**
   * List Pair Trades
   *
   * GET /v1/trades/ticks
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/recent-trades-history
   * - docs(sg/th): https://global-docs.upbit.com/reference/recent-trades-history
   * - docs(id): https://docs.upbit.co.id/reference/recent-trades-history
   *
   * Retrieves recent trades for the specified pair.
   */
  list(query: TradeListParams, options?: RequestOptions): APIPromise<TradeListResponse> {
    return this._client.get('/v1/trades/ticks', { query, ...options, __security: {} });
  }
}

export type TradeListResponse = Array<TradeListResponse.TradeListResponseItem>;

export namespace TradeListResponse {
  export interface TradeListResponseItem {
    /**
     * Trade direction — ASK (sell) or BID (buy).
     */
    ask_bid: 'ASK' | 'BID';

    /**
     * Price change from previous day's closing price. Calculated as "trade_price" -
     * "prev_closing_price".
     *
     * - Positive(+): current price rose from previous closing
     * - Negative(-): current price fell from previous closing
     * - 0: no change from previous closing
     */
    change_price: string;

    /**
     * Trading pair code.
     */
    market: string;

    /**
     * Previous day's closing price (UTC-based).
     */
    prev_closing_price: string;

    /**
     * Unique identifier for the trade.
     *
     * This field does not guarantee the sequence of trades.
     */
    sequential_id: number;

    /**
     * Milliseconds timestamp when the trade was executed.
     */
    timestamp: number;

    /**
     * Trade date (UTC-based).
     *
     * [Format] yyyy-MM-dd
     */
    trade_date_utc: string;

    /**
     * Most recent trade price.
     */
    trade_price: string;

    /**
     * Trade time (UTC-based).
     *
     * [Format] HH:mm:ss
     */
    trade_time_utc: string;

    /**
     * Most recent trade volume.
     */
    trade_volume: string;
  }
}

export interface TradeListParams {
  /**
   * Trading pair code to query.
   */
  market: string;

  /**
   * Number of trade records to retrieve.
   *
   * Up to 500 supported. Default: 1.
   */
  count?: number;

  /**
   * Cursor for pagination. Enter the "sequential_id" from the response to retrieve
   * the previous "count" trade records prior to that trade.
   */
  cursor?: string;

  /**
   * Day offset between the query date and the request date. Must specify the target
   * date; up to 7 days of history is supported (UTC-based).
   *
   * Integer between 1 and 7. If omitted, returns trades for the current date. If 7,
   * returns trades from 7 days ago in reverse chronological order.
   */
  days_ago?: number;

  /**
   * End time within the query date range (UTC). Optional parameter to retrieve
   * trades within a specific time of the query date.
   *
   * Accepts HHmmss or HH:mm:ss format. Trade list is returned in reverse
   * chronological order from the specified time.
   */
  to?: string;
}

export declare namespace Trades {
  export { type TradeListResponse as TradeListResponse, type TradeListParams as TradeListParams };
}
