
import type { Upbit } from '../client';

export abstract class APIResource {
  protected _client: Upbit;

  constructor(client: Upbit) {
    this._client = client;
  }
}
