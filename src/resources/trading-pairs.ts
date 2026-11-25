import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import { RequestOptions } from '../internal/request-options';

export class TradingPairs extends APIResource {
  /**
   * List Trading Pairs
   *
   * GET /v1/market/all
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/list-trading-pairs
   * - docs(sg/th): https://global-docs.upbit.com/reference/list-trading-pairs
   * - docs(id): https://docs.upbit.co.id/reference/list-trading-pairs
   *
   * Retrieves the list of all trading pairs supported by Upbit.
   */
  list(
    query: TradingPairListParams | null | undefined = {},
    options?: RequestOptions,
  ): APIPromise<TradingPairListResponse> {
    return this._client.get('/v1/market/all', { query, ...options, __security: {} });
  }
}

export type TradingPairListResponse = Array<TradingPairListResponse.TradingPairListResponseItem>;

export namespace TradingPairListResponse {
  export interface TradingPairListResponseItem {
    /**
     * English name of the digital asset.
     */
    english_name: string;

    /**
     * Trading pair code representing the market.
     *
     * [Example]: "SGD-BTC"
     */
    market: string;

    /**
     * Korean name of the digital asset.
     */
    korean_name?: string;

    /**
     * Market alert information.
     */
    market_event?: TradingPairListResponseItem.MarketEvent;

    /**
     * Trading pair warning status.
     */
    market_warning?: 'NONE' | 'CAUTION';
  }

  export namespace TradingPairListResponseItem {
    /**
     * Market alert information.
     */
    export interface MarketEvent {
      /**
       * Caution item status. If flagged, one or more of the following alert types may
       * apply.
       */
      caution?: MarketEvent.Caution;

      /**
       * Whether the trading pair is flagged as a warning item.
       */
      warning?: boolean;
    }

    export namespace MarketEvent {
      /**
       * Caution item status. If flagged, one or more of the following alert types may
       * apply.
       */
      export interface Caution {
        /**
         * Concentration of small accounts alert.
         */
        CONCENTRATION_OF_SMALL_ACCOUNTS?: boolean;

        /**
         * Deposit amount surge alert.
         */
        DEPOSIT_AMOUNT_SOARING?: boolean;

        /**
         * Global price difference alert.
         */
        GLOBAL_PRICE_DIFFERENCES?: boolean;

        /**
         * Price fluctuation alert.
         */
        PRICE_FLUCTUATIONS?: boolean;

        /**
         * Trading volume surge alert.
         */
        TRADING_VOLUME_SOARING?: boolean;
      }
    }
  }
}

export interface TradingPairListParams {
  /**
   * Whether to include detailed information in the query. If true, the response
   * includes detail fields such as caution or warning designation. Default: false.
   */
  is_details?: boolean;
}

export declare namespace TradingPairs {
  export {
    type TradingPairListResponse as TradingPairListResponse,
    type TradingPairListParams as TradingPairListParams,
  };
}
