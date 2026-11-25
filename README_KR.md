# Upbit SDK for TypeScript

[English](./README.md) | 한국어

[![NPM version](<https://img.shields.io/npm/v/@upbit-official/upbit-sdk.svg?label=npm%20(stable)>)](https://npmjs.org/package/@upbit-official/upbit-sdk)

Upbit SDK for TypeScript는 서버 사이드 TypeScript 또는 JavaScript 환경에서 Upbit REST API 및 WebSocket 실시간 데이터를 편리하게 사용할 수 있도록 설계되었습니다.
모든 요청 파라미터와 응답 필드에 대한 타입 정의를 포함하며, SDK의 전체 API 레퍼런스는 [api.md](api.md)에서 확인할 수 있습니다.

## 설치

TypeScript 5.8 이상이 필요하다. v1.2.0부터 `block_height`와 `withdraw_limit.fixed`는 `number`로 반환하므로 문자열을 기대하는 코드를 갱신한다. 가격·수량의 정밀도 보존용 문자열 표현은 유지한다.

```sh
npm install @upbit-official/upbit-sdk
```

## 사용법

### 인도네시아 API 주소

v1.2.0에서 `environment: 'id'`는 REST와 REST 주소에서 파생한 WebSocket 호스트에 `https://api.upbit.co.id`를 사용한다. `UPBIT_BASE_URL`이 설정돼 있어도 국가 기본값을 사용하려면 다음과 같이 지정한다.

```ts
const client = new Upbit({ environment: 'id', baseURL: null });
```

구버전에서는 `environment` 없이 `new Upbit({ baseURL: 'https://api.upbit.co.id' })`를 사용한다. 직접 설정한 REST·WebSocket 주소는 별도로 갱신한다. SDK 업데이트는 사용자 지정 주소를 바꾸지 않는다.

국가별 API 문서: [한국](https://docs.upbit.com/kr), [인도네시아](https://docs.upbit.co.id), [싱가포르·태국](https://global-docs.upbit.com).

SDK의 전체 API는 [api.md](api.md)에서 확인하세요.

WebSocket 연결에는 `@upbit-official/upbit-sdk/resources/ws-*/ws`의 해당 경로에서
`WsPublicWS`, `WsPrivateWS`, `WsInfoWS`를 가져와 사용한다.
[공개 연결 예제](examples/websocket-resource/ticker.ts)와
[수동 재구독 예제](examples/websocket-resource/reconnect.ts)를 참고한다.
Resource 재연결은 선택 사항이며 이미 보낸 구독을 자동으로 복원하지 않는다.
`reconnected` 이벤트에서 구독을 다시 보내야 한다. `wsStream` 호환 래퍼는 자동
재구독을 유지하며 2.x에서 제거할 예정이다.
이벤트 리스너는 동기적으로 호출한다. 비동기 리스너의 오류는 리스너 안에서 처리한다.

<!-- prettier-ignore -->
```js
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: process.env['UPBIT_ACCESS_KEY'],
  secretKey: process.env['UPBIT_SECRET_KEY'],
  // environment: 'sg', // 또는 'kr' | 'id' | 'th'; 기본값은 'kr'
});

const accounts = await client.accounts.list();
```

### 요청 및 응답 타입

이 SDK는 모든 요청 파라미터와 응답 필드에 대한 TypeScript 타입 정의를 포함합니다.

<!-- prettier-ignore -->
```ts
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  accessKey: process.env['UPBIT_ACCESS_KEY'],
  secretKey: process.env['UPBIT_SECRET_KEY'],
  // environment: 'sg', // 또는 'kr' | 'id' | 'th'; 기본값은 'kr'
});

const accounts: Upbit.AccountListResponse = await client.accounts.list();
```

각 메서드, 요청 파라미터, 응답 필드에 대한 문서는 docstring으로 제공되며, 대부분의 최신 에디터에서 마우스를 올리면 확인할 수 있습니다.

## 오류 처리

SDK가 API에 연결할 수 없거나, API가 성공이 아닌 상태 코드(4xx 또는 5xx)를 반환하면 `APIError`의 서브클래스가 발생합니다.

<!-- prettier-ignore -->
```ts
const accounts = await client.accounts.list().catch(async (err) => {
  if (err instanceof Upbit.APIError) {
    console.log(err.status);  // 404
    console.log(err.name);    // "not_found"  (Upbit API 오류명, 없으면 "")
    console.log(err.message); // "404 [not_found] no Route matched"
    console.log(err.headers); // {server: 'nginx', ...}
  } else {
    throw err;
  }
});
```

오류 코드 목록:

| 상태 코드 | 오류 타입                  |
| --------- | -------------------------- |
| 400       | `BadRequestError`          |
| 401       | `AuthenticationError`      |
| 403       | `PermissionDeniedError`    |
| 404       | `NotFoundError`            |
| 418       | `RateLimitPenaltyError`    |
| 422       | `UnprocessableEntityError` |
| 429       | `RateLimitError`           |
| >=500     | `InternalServerError`      |
| N/A       | `APIConnectionError`       |

### 재시도

일부 오류에 대해서는 기본적으로 짧은 지수 백오프와 함께 최대 2회까지 자동으로 재시도합니다. 연결 오류(네트워크 연결 문제 등), 408 Request Timeout, 409 Conflict, 429 Rate Limit, 500 이상 내부 오류는 기본적으로 재시도 대상에 포함됩니다.

`maxRetries` 옵션으로 재시도 설정을 변경하거나 비활성화할 수 있습니다.

<!-- prettier-ignore -->
```js
// 모든 요청의 기본값 설정:
const client = new Upbit({
  maxRetries: 0, // 기본값은 2
});

// 또는 요청별 설정:
await client.accounts.list({
  maxRetries: 5,
});
```

### 타임아웃

기본 타임아웃은 1분입니다. `timeout` 옵션으로 설정할 수 있습니다.

<!-- prettier-ignore -->
```ts
// 모든 요청의 기본값 설정:
const client = new Upbit({
  timeout: 20 * 1000, // 20초 (기본값은 1분)
});

// 요청별 설정:
await client.accounts.list({
  timeout: 5 * 1000,
});
```

타임아웃이 발생하면 `APIConnectionTimeoutError`가 발생합니다.

타임아웃된 요청은 [기본적으로 2회 재시도](#재시도)됩니다.

## 자동 페이지네이션

Upbit API의 목록 조회 메서드는 페이지네이션을 지원합니다. `for await ... of` 구문을 사용하면 모든 페이지의 항목을 순회할 수 있습니다.

```ts
async function fetchAllOrders(params) {
  const allOrders = [];
  // 필요에 따라 자동으로 다음 페이지를 가져옵니다.
  for await (const order of client.orders.listOpen()) {
    allOrders.push(order);
  }
  return allOrders;
}
```

한 번에 한 페이지씩 요청할 수도 있습니다.

```ts
let page = await client.orders.listOpen();
for (const order of page.items) {
  console.log(order);
}

// 수동 페이지네이션을 위한 편의 메서드:
while (page.hasNextPage()) {
  page = await page.getNextPage();
  // ...
}
```

## 고급 사용법

### 원시 Response 데이터 접근 (예: 헤더)

`fetch()`가 반환하는 "원시" `Response`는 모든 메서드가 반환하는 `APIPromise` 타입의 `.asResponse()` 메서드로 접근할 수 있습니다. 이 메서드는 성공 응답 헤더를 받는 즉시 반환되며, 응답 본문을 소비하지 않으므로 커스텀 파싱 또는 스트리밍 로직을 작성할 수 있습니다.

`.withResponse()` 메서드를 사용하면 파싱된 데이터와 함께 원시 `Response`를 얻을 수 있습니다. `.asResponse()`와 달리 이 메서드는 본문을 소비하며, 파싱이 완료된 뒤 반환됩니다.

<!-- prettier-ignore -->
```ts
const client = new Upbit();

const response = await client.accounts.list().asResponse();
console.log(response.headers.get('X-My-Header'));
console.log(response.statusText); // 기본 Response 객체에 접근

const { data: accounts, response: raw } = await client.accounts.list().withResponse();
console.log(raw.headers.get('X-My-Header'));
console.log(accounts);
```

### 로깅

> [!IMPORTANT]
> 모든 로그 메시지는 디버깅 전용입니다. 로그 메시지의 형식과 내용은 릴리스마다 변경될 수 있습니다.

#### 로그 레벨

로그 레벨은 다음 두 가지 방법으로 설정할 수 있습니다.

1. `UPBIT_LOG` 환경 변수로 설정
2. `logLevel` 클라이언트 옵션으로 설정 (환경 변수보다 우선)

```ts
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  logLevel: 'debug', // 모든 로그 메시지 표시
});
```

사용 가능한 로그 레벨 (상세 → 간략 순):

- `'debug'` - 디버그, 정보, 경고, 오류 메시지 표시
- `'info'` - 정보, 경고, 오류 메시지 표시
- `'warn'` - 경고 및 오류 메시지 표시 (기본값)
- `'error'` - 오류 메시지만 표시
- `'off'` - 모든 로깅 비활성화

`'debug'` 레벨에서는 헤더와 본문을 포함한 모든 HTTP 요청과 응답이 로깅됩니다. 일부 인증 관련 헤더는 가려지지만, 요청 및 응답 본문에 포함된 민감한 데이터는 여전히 출력될 수 있습니다.

#### 커스텀 로거

기본적으로 이 SDK는 `globalThis.console`에 로그를 출력합니다. 필요하다면 커스텀 로거를 사용할 수도 있습니다. [pino](https://www.npmjs.com/package/pino), [winston](https://www.npmjs.com/package/winston), [bunyan](https://www.npmjs.com/package/bunyan), [consola](https://www.npmjs.com/package/consola), [signale](https://www.npmjs.com/package/signale), [@std/log](https://jsr.io/@std/log) 등 대부분의 로깅 라이브러리를 지원합니다.

커스텀 로거를 사용하더라도 `logLevel` 옵션은 어떤 메시지를 출력할지 계속 제어합니다.

```ts
import Upbit from '@upbit-official/upbit-sdk';
import pino from 'pino';

const logger = pino();

const client = new Upbit({
  logger: logger.child({ name: 'Upbit' }),
  logLevel: 'debug', // 모든 메시지를 pino로 전달해 필터링
});
```

### 커스텀 요청 / 문서화되지 않은 항목 사용

이 SDK는 문서화된 API를 편리하게 사용할 수 있도록 타입이 정의되어 있습니다. 문서화되지 않은 엔드포인트, 파라미터, 응답 속성이 필요한 경우에도 SDK를 사용할 수 있습니다.

#### 문서화되지 않은 엔드포인트

문서화되지 않은 엔드포인트에 요청하려면 `client.get`, `client.post` 등의 HTTP 메서드를 사용하세요.

```ts
await client.post('/some/path', {
  body: { some_prop: 'foo' },
  query: { some_query_arg: 'bar' },
});
```

#### 문서화되지 않은 요청 파라미터

문서화되지 않은 파라미터를 사용하려면 `// @ts-expect-error`를 사용할 수 있습니다.

```ts
client.accounts.list({
  // ...
  // @ts-expect-error baz는 아직 공개되지 않음
  baz: 'undocumented option',
});
```

`GET` 요청의 경우 추가 파라미터는 쿼리로, 그 외 요청은 본문으로 전송됩니다.

추가 인수를 직접 전달하려면 `query`, `body`, `headers` 요청 옵션을 사용하세요.

#### 문서화되지 않은 응답 속성

문서화되지 않은 응답 속성에 접근하려면 `// @ts-expect-error`를 사용하거나, 응답 객체를 필요한 타입으로 캐스팅할 수 있습니다.

### fetch 클라이언트 커스터마이징

기본적으로 이 SDK는 전역 `fetch` 함수가 정의되어 있다고 가정합니다.

다른 `fetch` 함수를 사용하려면 전역에 폴리필하거나,

```ts
import fetch from 'my-fetch';

globalThis.fetch = fetch;
```

클라이언트에 직접 전달할 수 있습니다.

```ts
import Upbit from '@upbit-official/upbit-sdk';
import fetch from 'my-fetch';

const client = new Upbit({ fetch });
```

### Fetch 옵션

`fetch` 함수를 오버라이드하지 않고 커스텀 `fetch` 옵션을 설정하려면, 클라이언트 초기화 시 또는 요청 시 `fetchOptions` 객체를 제공하세요. 요청별 옵션은 클라이언트 옵션보다 우선합니다.

```ts
import Upbit from '@upbit-official/upbit-sdk';

const client = new Upbit({
  fetchOptions: {
    // `RequestInit` 옵션
  },
});
```

#### 프록시 설정

프록시 동작을 변경하려면 런타임별 프록시 옵션을 요청에 추가하는 커스텀 `fetchOptions`를 제공하세요.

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

## 시맨틱 버전 관리

이 패키지는 일반적으로 [SemVer](https://semver.org/spec/v2.0.0.html) 규약을 따르지만, 일부 하위 호환성에 영향을 주는 변경이 마이너 버전에 포함될 수 있습니다.

1. 런타임 동작에는 영향을 주지 않고 정적 타입만 변경하는 경우
2. 기술적으로는 공개되어 있지만 외부 사용을 의도하지 않았거나 문서화되지 않은 SDK 내부 변경
3. 대부분의 사용자에게 실질적인 영향이 없을 것으로 판단되는 변경

하위 호환성을 중요하게 생각하며, 원활한 업그레이드 경험을 제공하기 위해 노력하고 있습니다.

## 요구사항

TypeScript 5.8 이상을 지원합니다.

웹 브라우저에서 SDK를 직접 사용하는 방식은 현재 공식 지원하지 않습니다. JWT 인증과 WebSocket 연결은 Node.js API에 의존합니다.

지원 런타임:

- Node.js 22 LTS 이상 ([EOL이 도래하지 않은](https://endoflife.date/nodejs)) 버전
- Deno v1.28.0 이상
- Bun 1.0 이상
- Cloudflare Workers
- Vercel Edge Runtime
- Jest 28 이상 (`"node"` 환경, `"jsdom"`은 현재 지원되지 않음)
- Nitro v2.6 이상

React Native는 현재 지원되지 않습니다.

## 기여

현재 업비트 SDK는 초기 출시 단계로, 외부 Issue 등록 및 PR 기여는 아직 운영하고 있지 않습니다.
버그 제보나 개선 의견은 개발자 지원 채널(open-api@upbit.com)을 통해 전달해 주시기 바랍니다.
외부 기여 채널은 향후 운영 안정화 상황에 맞춰 순차적으로 오픈하는 방안을 검토하고 있습니다.

© 2026 Dunamu Inc. All rights reserved.
