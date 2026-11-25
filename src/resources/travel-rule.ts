import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import { RequestOptions } from '../internal/request-options';

export class TravelRule extends APIResource {
  /**
   * List Travel Rule Supporting VASPs
   *
   * GET /v1/travel_rule/vasps
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/list-travelrule-vasps
   * - docs(sg/th): https://global-docs.upbit.com/reference/list-travelrule-vasps
   * - docs(id): https://docs.upbit.co.id/reference/list-travelrule-vasps
   *
   * Retrieves the list of exchanges supporting Travel Rule.
   *
   * @example
   * ```ts
   * const response = await client.travelRule.listVasps();
   * ```
   */
  listVasps(options?: RequestOptions): APIPromise<TravelRuleListVaspsResponse> {
    return this._client.get('/v1/travel_rule/vasps', options);
  }

  /**
   * Verify Travel Rule by Deposit TxID
   *
   * POST /v1/travel_rule/deposit/txid
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/verify-travelrule-by-txid
   * - docs(sg/th): https://global-docs.upbit.com/reference/verify-travelrule-by-txid
   * - docs(id): https://docs.upbit.co.id/reference/verify-travelrule-by-txid
   *
   * Retrieves travel rule verification using the deposit TxID.
   *
   * @example
   * ```ts
   * const verificationResult =
   *   await client.travelRule.verifyDepositByTxid({
   *     currency: 'ETH',
   *     net_type: 'ETH',
   *     txid: '5b871d34-fe38-4025-8f5c-9b22028f85d3',
   *     vasp_uuid: '8d4fe968-82b2-42e5-822f-3840a245f802',
   *   });
   * ```
   */
  verifyDepositByTxid(
    body: TravelRuleVerifyDepositByTxidParams,
    options?: RequestOptions,
  ): APIPromise<VerificationResult> {
    return this._client.post('/v1/travel_rule/deposit/txid', { body, ...options });
  }

  /**
   * Verify Travel Rule by Deposit UUID
   *
   * POST /v1/travel_rule/deposit/uuid
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/verify-travelrule-by-uuid
   * - docs(sg/th): https://global-docs.upbit.com/reference/verify-travelrule-by-uuid
   * - docs(id): https://docs.upbit.co.id/reference/verify-travelrule-by-uuid
   *
   * Retrieves travel rule verification using the deposit UUID.
   *
   * @example
   * ```ts
   * const verificationResult =
   *   await client.travelRule.verifyDepositByUuid({
   *     deposit_uuid: '5b871d34-fe38-4025-8f5c-9b22028f85d3',
   *     vasp_uuid: '8d4fe968-82b2-42e5-822f-3840a245f802',
   *   });
   * ```
   */
  verifyDepositByUuid(
    body: TravelRuleVerifyDepositByUuidParams,
    options?: RequestOptions,
  ): APIPromise<VerificationResult> {
    return this._client.post('/v1/travel_rule/deposit/uuid', { body, ...options });
  }
}

export interface VerificationResult {
  /**
   * Deposit status.
   *
   * - `PROCESSING`: Deposit in progress (digital asset only)
   * - `ACCEPTED`: Completed
   * - `CANCELLED`: Cancelled
   * - `REJECTED`: Rejected
   * - `TRAVEL_RULE_SUSPECTED`: Awaiting additional Travel Rule verification (digital
   *   assets only)
   * - `REFUNDING`: Refund in progress
   * - `REFUNDED`: Refunded (digital asset only)
   */
  deposit_state:
    | 'PROCESSING'
    | 'ACCEPTED'
    | 'CANCELLED'
    | 'REJECTED'
    | 'TRAVEL_RULE_SUSPECTED'
    | 'REFUNDING'
    | 'REFUNDED';

  /**
   * Unique identifier (UUID) for the deposit to verify.
   */
  deposit_uuid: string;

  /**
   * Result of the account verification process.
   */
  verification_result: string;
}

export type TravelRuleListVaspsResponse = Array<TravelRuleListVaspsResponse.TravelRuleListVaspsResponseItem>;

export namespace TravelRuleListVaspsResponse {
  export interface TravelRuleListVaspsResponseItem {
    /**
     * Indicates whether deposits are available from the VASP.
     */
    depositable: boolean;

    /**
     * Exchange name. Name of the VASP (Virtual Asset Service Provider).
     */
    vasp_name: string;

    /**
     * Unique identifier (UUID) of the exchange. Uniquely assigned VASP identifier for
     * the transfer.
     */
    vasp_uuid: string;

    /**
     * Indicates whether withdrawals are available to the VASP.
     */
    withdrawable: boolean;
  }
}

export interface TravelRuleVerifyDepositByTxidParams {
  /**
   * Currency code to be queried.
   */
  currency: string;

  /**
   * Blockchain network identifier for deposit/withdrawal of digital assets. Used as
   * a filter parameter to specify the network.
   */
  net_type: string;

  /**
   * Transaction ID of the deposit to be verified.
   */
  txid: string;

  /**
   * Unique identifier (UUID) of the counterparty exchange from which the asset was
   * withdrawn.
   */
  vasp_uuid: string;
}

export interface TravelRuleVerifyDepositByUuidParams {
  /**
   * Unique identifier (UUID) for the deposit to verify.
   */
  deposit_uuid: string;

  /**
   * Unique identifier (UUID) of the counterparty exchange from which the asset was
   * withdrawn.
   */
  vasp_uuid: string;
}

export declare namespace TravelRule {
  export {
    type VerificationResult as VerificationResult,
    type TravelRuleListVaspsResponse as TravelRuleListVaspsResponse,
    type TravelRuleVerifyDepositByTxidParams as TravelRuleVerifyDepositByTxidParams,
    type TravelRuleVerifyDepositByUuidParams as TravelRuleVerifyDepositByUuidParams,
  };
}
