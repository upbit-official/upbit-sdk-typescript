import { APIResource } from '../core/resource';
import { APIPromise } from '../core/api-promise';
import { RequestOptions } from '../internal/request-options';

export class APIKeys extends APIResource {
  /**
   * List API Keys
   *
   * GET /v1/api_keys
   *
   * - docs(kr): https://docs.upbit.com/kr/reference/list-api-keys
   * - Supported only in Korea.
   *
   * 계정의 모든 API Key 목록과 각 Key의 만료일자를 조회합니다.
   */
  list(options?: RequestOptions): APIPromise<APIKeyListResponse> {
    return this._client.get('/v1/api_keys', options);
  }
}

export type APIKeyListResponse = Array<APIKeyListResponse.APIKeyListResponseItem>;

export namespace APIKeyListResponse {
  export interface APIKeyListResponseItem {
    /**
     * Access key of the API key.
     */
    access_key: string;

    /**
     * Expiration timestamp of the access key.
     *
     * [Format] yyyy-MM-dd'T'HH:mm:ss+09:00
     */
    expire_at: string;
  }
}

export declare namespace APIKeys {
  export { type APIKeyListResponse as APIKeyListResponse };
}
