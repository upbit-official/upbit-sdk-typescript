import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import { RequestOptions } from '../internal/request-options';

export class Accounts extends APIResource {
  /**
   * Get Account Balances
   *
   * GET /v1/accounts
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/get-balance
   * - docs(sg/th): https://global-docs.upbit.com/reference/get-balance
   * - docs(id): https://docs.upbit.co.id/reference/get-balance
   *
   * Retrieves the list of assets and balances owned by the account.
   */
  list(options?: RequestOptions): APIPromise<AccountListResponse> {
    return this._client.get('/v1/accounts', options);
  }
}

export type AccountListResponse = Array<AccountListResponse.AccountListResponseItem>;

export namespace AccountListResponse {
  export interface AccountListResponseItem {
    /**
     * Average buy price of the asset.
     */
    avg_buy_price: string;

    /**
     * Indicates whether the average buy price has been modified.
     */
    avg_buy_price_modified: boolean;

    /**
     * Available amount or volume for orders. For digital assets, this represents the
     * available quantity. For fiat currency, this represents the available amount.
     */
    balance: string;

    /**
     * Currency code to be queried.
     */
    currency: string;

    /**
     * Amount or quantity locked by pending orders or withdrawals.
     */
    locked: string;

    /**
     * Currency unit used as the basis for avg_buy_price.
     */
    unit_currency: string;
  }
}

export declare namespace Accounts {
  export { type AccountListResponse as AccountListResponse };
}
