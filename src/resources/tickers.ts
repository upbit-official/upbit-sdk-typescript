import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import { RequestOptions } from '../internal/request-options';

export class Tickers extends APIResource {
  /**
   * List Tickers by Market
   *
   * GET /v1/ticker/all
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/list-quote-tickers
   * - docs(sg/th): https://global-docs.upbit.com/reference/list-quote-tickers
   * - docs(id): https://docs.upbit.co.id/reference/list-quote-tickers
   *
   * Retrieves current price information of all pairs in the specified market(quote
   * currency).
   */
  listByQuoteCurrencies(
    query: TickerListByQuoteCurrenciesParams,
    options?: RequestOptions,
  ): APIPromise<TickerListByQuoteCurrenciesResponse> {
    return this._client.get('/v1/ticker/all', { query, ...options, __security: {} });
  }

  /**
   * List Tickers by Pairs
   *
   * GET /v1/ticker
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/list-tickers
   * - docs(sg/th): https://global-docs.upbit.com/reference/list-tickers
   * - docs(id): https://docs.upbit.co.id/reference/list-tickers
   *
   * Retrieves the current price for the specified pair. Returns the ticker snapshot
   * of the pair at the time of the request.
   */
  listByTradingPairs(
    query: TickerListByTradingPairsParams,
    options?: RequestOptions,
  ): APIPromise<TickerListByTradingPairsResponse> {
    return this._client.get('/v1/ticker', { query, ...options, __security: {} });
  }
}

export interface Ticker {
  /**
   * Accumulated trade amount since UTC midnight.
   */
  acc_trade_price: string;

  /**
   * Accumulated trade amount over the past 24 hours.
   */
  acc_trade_price_24h: string;

  /**
   * Accumulated trade volume since UTC midnight.
   */
  acc_trade_volume: string;

  /**
   * Accumulated trade volume over the past 24 hours.
   */
  acc_trade_volume_24h: string;

  /**
   * Price change status.
   *
   * - `EVEN`: No change
   * - `RISE`: Price rose
   * - `FALL`: Price fell
   */
  change: 'EVEN' | 'RISE' | 'FALL';

  /**
   * Absolute price change from previous day's closing price.
   *
   * Calculated as "trade_price" - "prev_closing_price".
   */
  change_price: string;

  /**
   * Absolute price change rate from previous day's closing price.
   *
   * Calculated as ("trade_price" - "prev_closing_price") / "prev_closing_price".
   */
  change_rate: string;

  /**
   * Highest trading price of the trading pair.
   */
  high_price: string;

  /**
   * Date of 52-week highest price.
   *
   * [Format] yyyy-MM-dd
   */
  highest_52_week_date: string;

  /**
   * 52-week highest price.
   */
  highest_52_week_price: string;

  /**
   * Lowest trading price of the trading pair.
   */
  low_price: string;

  /**
   * Date of 52-week lowest price.
   *
   * [Format] yyyy-MM-dd
   */
  lowest_52_week_date: string;

  /**
   * 52-week lowest price.
   */
  lowest_52_week_price: string;

  /**
   * Trading pair code.
   */
  market: string;

  /**
   * Opening price of the trading pair.
   */
  opening_price: string;

  /**
   * Previous day's closing price (UTC-based).
   */
  prev_closing_price: string;

  /**
   * Signed price change from previous day's closing price. Calculated as
   * "trade_price" - "prev_closing_price".
   *
   * - Positive(+): price rose
   * - Negative(-): price fell
   */
  signed_change_price: string;

  /**
   * Signed price change rate from previous day's closing price. Calculated as
   * ("trade_price" - "prev_closing_price") / "prev_closing_price".
   *
   * - Positive(+): price rose
   * - Negative(-): price fell
   *
   * [Example] 0.015 = 1.5% increase
   */
  signed_change_rate: string;

  /**
   * Timestamp (ms) when the ticker information was recorded.
   */
  timestamp: number;

  /**
   * Most recent trade date (UTC-based).
   *
   * [Format] yyyyMMdd
   */
  trade_date: string;

  /**
   * Current (closing) price of the trading pair.
   */
  trade_price: string;

  /**
   * Most recent trade time (UTC-based).
   *
   * [Format] HHmmss
   */
  trade_time: string;

  /**
   * Milliseconds timestamp when the trade was executed.
   */
  trade_timestamp: number;

  /**
   * Most recent trade volume.
   */
  trade_volume: string;

  /**
   * Most recent trade date (KST-based). Supported in KOREA only.
   *
   * [Format] yyyyMMdd
   */
  trade_date_kst?: string;

  /**
   * Most recent trade time (KST-based). Supported in KOREA only.
   *
   * [Format] HHmmss
   */
  trade_time_kst?: string;
}

export type TickerListByQuoteCurrenciesResponse = Array<Ticker>;

export type TickerListByTradingPairsResponse = Array<Ticker>;

export interface TickerListByQuoteCurrenciesParams {
  /**
   * List of quote currencies to query. For multiple markets, use comma-separated
   * format.
   *
   * [Example] SGD,BTC
   */
  quote_currencies: string;
}

export interface TickerListByTradingPairsParams {
  /**
   * List of trading pairs to query.
   *
   * For multiple pairs, use comma-separated format.
   *
   * [Example] SGD-BTC,SGD-ETH
   */
  markets: string;
}

export declare namespace Tickers {
  export {
    type Ticker as Ticker,
    type TickerListByQuoteCurrenciesResponse as TickerListByQuoteCurrenciesResponse,
    type TickerListByTradingPairsResponse as TickerListByTradingPairsResponse,
    type TickerListByQuoteCurrenciesParams as TickerListByQuoteCurrenciesParams,
    type TickerListByTradingPairsParams as TickerListByTradingPairsParams,
  };
}
