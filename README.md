# Upbit SDK for TypeScript

English | [한국어](./README_KR.md)

[![NPM version](<https://img.shields.io/npm/v/@upbit-official/upbit-sdk.svg?label=npm%20(stable)>)](https://npmjs.org/package/@upbit-official/upbit-sdk)

The Upbit SDK for TypeScript is designed to make it easy to use the Upbit REST API and real-time WebSocket data in server-side TypeScript or JavaScript environments.
It includes type definitions for all request parameters and response fields. For the complete SDK API reference, see [api.md](api.md).

## Installation

Requires TypeScript 5.8 or later. In v1.2.0, `block_height` and `withdraw_limit.fixed` are returned as `number`; update code that expects strings. Prices and quantities retain their precision-preserving string representations.

```sh
npm install @upbit-official/upbit-sdk
```

## Usage

### Indonesia API host

In v1.2.0, `environment: 'id'` uses `https://api.upbit.co.id` for REST and the derived WebSocket host. To select the environment even when `UPBIT_BASE_URL` is set:

```ts
const client = new Upbit({ environment: 'id', baseURL: null });
```

On older SDK versions, use `new Upbit({ baseURL: 'https://api.upbit.co.id' })` without `environment`. Update any explicitly configured REST or WebSocket URL; upgrading does not replace custom URLs.

API documentation: [Korea](https://docs.upbit.com/kr), [Indonesia](https://docs.upbit.co.id), [Singapore and Thailand](https://global-docs.upbit.com).

The full API of this SDK can be found in [api.md](api.md).

For WebSocket connections, use `WsPublicWS`, `WsPrivateWS`, or `WsInfoWS` from
the corresponding `@upbit-official/upbit-sdk/resources/ws-*/ws` package path.
See the [public example](examples/websocket-resource/ticker.ts) and
[manual resubscription example](examples/websocket-resource/reconnect.ts).
Resource reconnection is opt-in and does not restore previously sent subscriptions;
send them again on `reconnected`. The `wsStream` compatibility wrapper retains
automatic resubscription and is deprecated for removal in 2.x.
Event listeners are synchronous; handle errors inside an async listener.

<!-- prettier-ignore -->
```js
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: process.env['UPBIT_ACCESS_KEY'],
  secretKey: process.env['UPBIT_SECRET_KEY'],
  // environment: 'sg', // or 'kr' | 'id' | 'th'; defaults to 'kr'
});

const accounts = await client.accounts.list();
```

### Request & Response types

This SDK includes TypeScript definitions for all request params and response fields. You may import and use them like so:

<!-- prettier-ignore -->
```ts
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: process.env['UPBIT_ACCESS_KEY'],
  secretKey: process.env['UPBIT_SECRET_KEY'],
  // environment: 'sg', // or 'kr' | 'id' | 'th'; defaults to 'kr'
});

const accounts: Upbit.AccountListResponse = await client.accounts.list();
```

Documentation for each method, request param, and response field are available in docstrings and will appear on hover in most modern editors.

## Handling errors

When the SDK is unable to connect to the API,
or if the API returns a non-success status code (i.e., 4xx or 5xx response),
a subclass of `APIError` will be thrown:

<!-- prettier-ignore -->
```ts
const accounts = await client.accounts.list().catch(async (err) => {
  if (err instanceof Upbit.APIError) {
    console.log(err.status);  // 404
    console.log(err.name);    // "not_found"  (Upbit API error name, or "" if absent)
    console.log(err.message); // "404 [not_found] no Route matched"
    console.log(err.headers); // {server: 'nginx', ...}
  } else {
    throw err;
  }
});
```

Error codes are as follows:

| Status Code | Error Type                 |
| ----------- | -------------------------- |
| 400         | `BadRequestError`          |
| 401         | `AuthenticationError`      |
| 403         | `PermissionDeniedError`    |
| 404         | `NotFoundError`            |
| 418         | `RateLimitPenaltyError`    |
| 422         | `UnprocessableEntityError` |
| 429         | `RateLimitError`           |
| >=500       | `InternalServerError`      |
| N/A         | `APIConnectionError`       |

### Retries

Certain errors will be automatically retried 2 times by default, with a short exponential backoff.
Connection errors (for example, due to a network connectivity problem), 408 Request Timeout, 409 Conflict,
429 Rate Limit, and >=500 Internal errors will all be retried by default.

You can use the `maxRetries` option to configure or disable this:

<!-- prettier-ignore -->
```js
// Configure the default for all requests:
const client = new Upbit({
  maxRetries: 0, // default is 2
});

// Or, configure per-request:
await client.accounts.list({
  maxRetries: 5,
});
```

### Timeouts

Requests time out after 1 minute by default. You can configure this with a `timeout` option:

<!-- prettier-ignore -->
```ts
// Configure the default for all requests:
const client = new Upbit({
  timeout: 20 * 1000, // 20 seconds (default is 1 minute)
});

// Override per-request:
await client.accounts.list({
  timeout: 5 * 1000,
});
```

On timeout, an `APIConnectionTimeoutError` is thrown.

Note that requests which time out will be [retried twice by default](#retries).

## Auto-pagination

List methods in the Upbit API are paginated.
You can use the `for await … of` syntax to iterate through items across all pages:

```ts
async function fetchAllOrders(params) {
  const allOrders = [];
  // Automatically fetches more pages as needed.
  for await (const order of client.orders.listOpen()) {
    allOrders.push(order);
  }
  return allOrders;
}
```

Alternatively, you can request a single page at a time:

```ts
let page = await client.orders.listOpen();
for (const order of page.items) {
  console.log(order);
}

// Convenience methods are provided for manually paginating:
while (page.hasNextPage()) {
  page = await page.getNextPage();
  // ...
}
```

## Advanced Usage

### Accessing raw Response data (e.g., headers)

The "raw" `Response` returned by `fetch()` can be accessed through the `.asResponse()` method on the `APIPromise` type that all methods return.
This method returns as soon as the headers for a successful response are received and does not consume the response body, so you are free to write custom parsing or streaming logic.

You can also use the `.withResponse()` method to get the raw `Response` along with the parsed data.
Unlike `.asResponse()` this method consumes the body, returning once it is parsed.

<!-- prettier-ignore -->
```ts
const client = new Upbit();

const response = await client.accounts.list().asResponse();
console.log(response.headers.get('X-My-Header'));
console.log(response.statusText); // access the underlying Response object

const { data: accounts, response: raw } = await client.accounts.list().withResponse();
console.log(raw.headers.get('X-My-Header'));
console.log(accounts);
```

### Logging

> [!IMPORTANT]
> All log messages are intended for debugging only. The format and content of log messages
> may change between releases.

#### Log levels

The log level can be configured in two ways:

1. Via the `UPBIT_LOG` environment variable
2. Using the `logLevel` client option (overrides the environment variable if set)

```ts
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  logLevel: 'debug', // Show all log messages
});
```

Available log levels, from most to least verbose:

- `'debug'` - Show debug messages, info, warnings, and errors
- `'info'` - Show info messages, warnings, and errors
- `'warn'` - Show warnings and errors (default)
- `'error'` - Show only errors
- `'off'` - Disable all logging

At the `'debug'` level, all HTTP requests and responses are logged, including headers and bodies.
Some authentication-related headers are redacted, but sensitive data in request and response bodies
may still be visible.

#### Custom logger

By default, this SDK logs to `globalThis.console`. You can also provide a custom logger.
Most logging libraries are supported, including [pino](https://www.npmjs.com/package/pino), [winston](https://www.npmjs.com/package/winston), [bunyan](https://www.npmjs.com/package/bunyan), [consola](https://www.npmjs.com/package/consola), [signale](https://www.npmjs.com/package/signale), and [@std/log](https://jsr.io/@std/log).
When providing a custom logger, the `logLevel` option still controls which messages are emitted, messages
below the configured level will not be sent to your logger.

```ts
import Upbit from '@upbit-official/upbit-sdk';
import pino from 'pino';

const logger = pino();

const client = new Upbit({
  logger: logger.child({ name: 'Upbit' }),
  logLevel: 'debug', // Send all messages to pino, allowing it to filter
});
```

### Making custom/undocumented requests

This SDK is typed for convenient access to the documented API. If you need to access undocumented
endpoints, params, or response properties, the SDK can still be used.

#### Undocumented endpoints

To make requests to undocumented endpoints, you can use `client.get`, `client.post`, and other HTTP verbs.
Options on the client, such as retries, will be respected when making these requests.

```ts
await client.post('/some/path', {
  body: { some_prop: 'foo' },
  query: { some_query_arg: 'bar' },
});
```

#### Undocumented request params

To make requests using undocumented parameters, you may use `// @ts-expect-error` on the undocumented
parameter. This SDK doesn't validate at runtime that the request matches the type, so any extra values you
send will be sent as-is.

```ts
client.accounts.list({
  // ...
  // @ts-expect-error baz is not yet public
  baz: 'undocumented option',
});
```

For requests with the `GET` verb, any extra params will be in the query, all other requests will send the
extra param in the body.

If you want to explicitly send an extra argument, you can do so with the `query`, `body`, and `headers` request
options.

#### Undocumented response properties

To access undocumented response properties, you may access the response object with `// @ts-expect-error` on
the response object, or cast the response object to the requisite type. Like the request params, we do not
validate or strip extra properties from the response from the API.

### Customizing the fetch client

By default, this SDK expects a global `fetch` function is defined.

If you want to use a different `fetch` function, you can either polyfill the global:

```ts
import fetch from 'my-fetch';

globalThis.fetch = fetch;
```

Or pass it to the client:

```ts
import Upbit from '@upbit-official/upbit-sdk';
import fetch from 'my-fetch';

const client = new Upbit({ fetch });
```

### Fetch options

If you want to set custom `fetch` options without overriding the `fetch` function, you can provide a `fetchOptions` object when instantiating the client or making a request. (Request-specific options override client options.)

```ts
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  fetchOptions: {
    // `RequestInit` options
  },
});
```

#### Configuring proxies

To modify proxy behavior, you can provide custom `fetchOptions` that add runtime-specific proxy
options to requests:

<img src="https://raw.githubusercontent.com/stainless-api/sdk-assets/refs/heads/main/node.svg" align="top" width="18" height="21"> **Node** <sup>[[docs](https://github.com/nodejs/undici/blob/main/docs/docs/api/ProxyAgent.md#example---proxyagent-with-fetch)]</sup>

```ts
import Upbit from '@upbit-official/upbit-sdk';
import * as undici from 'undici';

const proxyAgent = new undici.ProxyAgent('http://localhost:8888');
const client = new Upbit({
  fetchOptions: {
    dispatcher: proxyAgent,
  },
});
```

<img src="https://raw.githubusercontent.com/stainless-api/sdk-assets/refs/heads/main/bun.svg" align="top" width="18" height="21"> **Bun** <sup>[[docs](https://bun.sh/guides/http/proxy)]</sup>

```ts
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  fetchOptions: {
    proxy: 'http://localhost:8888',
  },
});
```

<img src="https://raw.githubusercontent.com/stainless-api/sdk-assets/refs/heads/main/deno.svg" align="top" width="18" height="21"> **Deno** <sup>[[docs](https://docs.deno.com/api/deno/~/Deno.createHttpClient)]</sup>

```ts
import Upbit from 'npm:@upbit-official/upbit-sdk';

const httpClient = Deno.createHttpClient({ proxy: { url: 'http://localhost:8888' } });
const client = new Upbit({
  fetchOptions: {
    client: httpClient,
  },
});
```

## Semantic versioning

This package generally follows [SemVer](https://semver.org/spec/v2.0.0.html) conventions, though certain backwards-incompatible changes may be released as minor versions:

1. Changes that only affect static types, without breaking runtime behavior.
2. Changes to SDK internals which are technically public but not intended or documented for external use.
3. Changes that we do not expect to impact the vast majority of users in practice.

We take backwards-compatibility seriously and work hard to ensure you can rely on a smooth upgrade experience.

## Requirements

TypeScript >= 5.8 is supported.

Direct use of this SDK in web browsers is not currently supported. JWT authentication and WebSocket connections depend on Node.js APIs.

The following runtimes are supported:

- Node.js 22 LTS or later ([non-EOL](https://endoflife.date/nodejs)) versions.
- Deno v1.28.0 or higher.
- Bun 1.0 or later.
- Cloudflare Workers.
- Vercel Edge Runtime.
- Jest 28 or greater with the `"node"` environment (`"jsdom"` is not supported at this time).
- Nitro v2.6 or greater.

Note that React Native is not supported at this time.

## Contribution

The Upbit SDK is in its initial release phase, and public contributions (Issues/PRs) are currently closed.
For bug reports and feedback, please email open-api@upbit.com.
We are considering opening external contribution channels in phases as the SDK becomes more stable.

© 2026 Dunamu Inc. All rights reserved.

### Query subscriptions on an open stream

This example uses the deprecated `wsStream` compatibility wrapper.

`listSubscriptions()` queries the currently open connection belonging to the same
stream. Start consuming the stream before querying; calling before the connection
opens rejects. The query preserves the response format and matches the response
by its request ticket.

```ts
const stream = client.wsStream.ticker(['KRW-BTC']);
for await (const event of stream) {
  console.log(event);
  const subscriptions = await stream.listSubscriptions();
  console.log(subscriptions);
  break;
}
```

The response uses `result` and `ticket` in DEFAULT/JSON_LIST, or `rslt` and `tckt`
in SIMPLE/SIMPLE_LIST. Server API error frames are received as messages. Connection,
transport, and parsing failures retain their existing SDK error handling.
