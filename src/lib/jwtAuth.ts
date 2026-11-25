import { createHmac, createHash } from 'crypto';
import { uuid4 } from '../internal/utils/uuid';
import { stringifyQuery } from '../internal/utils/query';

function base64url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Creates a JWT token for Upbit API authentication (HS256).
 *
 * Percent-decodes the final URL query before hashing, or serializes queryParams
 * when no queryString is supplied. An empty query does not add a hash.
 */
export function createJwtToken(
  accessKey: string,
  secretKey: string,
  queryParams?: Record<string, unknown> | null,
  queryString?: string,
): string {
  const header = { alg: 'HS256', typ: 'JWT' };

  const payload: Record<string, unknown> = {
    access_key: accessKey,
    nonce: uuid4(),
  };

  if (queryString === undefined && queryParams && Object.keys(queryParams).length > 0) {
    queryString = stringifyQuery(queryParams);
  }
  if (queryString) {
    const queryHash = createHash('sha512').update(decodeURIComponent(queryString), 'utf8').digest('hex');
    payload['query_hash'] = queryHash;
    payload['query_hash_alg'] = 'SHA512';
  }

  const encodedHeader = base64url(Buffer.from(JSON.stringify(header)));
  const encodedPayload = base64url(Buffer.from(JSON.stringify(payload)));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = base64url(createHmac('sha256', secretKey).update(signingInput).digest());

  return `${signingInput}.${signature}`;
}
