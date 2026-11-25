import { runInNewContext } from 'node:vm';
import Upbit from '@upbit-official/upbit-sdk';
import { readEnv } from '../../src/internal/utils/env';
import { formatRequestDetails } from '../../src/internal/utils/log';

describe('environment values', () => {
  test.each([
    [undefined, undefined],
    ['', undefined],
    [' \t\n', undefined],
    [' value ', 'value'],
  ])('normalizes Node and Deno values %p to %p', (input, expected) => {
    const evaluate = `(${readEnv.toString()})('UPBIT_TEST_VALUE')`;
    expect(runInNewContext(evaluate, { process: { env: { UPBIT_TEST_VALUE: input } } })).toBe(expected);
    expect(runInNewContext(evaluate, { Deno: { env: { get: () => input } } })).toBe(expected);
  });

  test('empty authentication environment values leave credentials unset', () => {
    const accessKey = process.env['UPBIT_ACCESS_KEY'];
    const secretKey = process.env['UPBIT_SECRET_KEY'];
    try {
      process.env['UPBIT_ACCESS_KEY'] = ' ';
      process.env['UPBIT_SECRET_KEY'] = '';
      const client = new Upbit();
      expect(client.accessKey).toBeNull();
      expect(client.secretKey).toBeNull();
    } finally {
      if (accessKey === undefined) delete process.env['UPBIT_ACCESS_KEY'];
      else process.env['UPBIT_ACCESS_KEY'] = accessKey;
      if (secretKey === undefined) delete process.env['UPBIT_SECRET_KEY'];
      else process.env['UPBIT_SECRET_KEY'] = secretKey;
    }
  });
});

test.each(['record', 'Headers'])('masks sensitive mixed-case headers in %s', (kind) => {
  const headers = {
    Authorization: 'authorization-secret',
    'API-Key': 'api-key-secret',
    'X-aPi-KeY': 'x-api-key-secret',
    Cookie: 'cookie-secret',
    'Set-Cookie': 'set-cookie-secret',
    'X-Request-ID': 'request-id',
  };
  const result = formatRequestDetails({ headers: kind === 'Headers' ? new Headers(headers) : headers });
  const normalized = Object.fromEntries(
    Object.entries(result.headers ?? {}).map(([name, value]) => [name.toLowerCase(), value]),
  );
  expect(normalized).toEqual({
    authorization: '***',
    'api-key': '***',
    'x-api-key': '***',
    cookie: '***',
    'set-cookie': '***',
    'x-request-id': 'request-id',
  });
  expect(JSON.stringify(result)).not.toContain('secret');
});
