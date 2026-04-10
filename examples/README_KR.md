[English](./README.md) | 한국어

# 예제 코드

이 디렉토리에는 Upbit TypeScript SDK의 주요 기능을 시나리오 형태로 보여주는 예제가 포함되어 있습니다.

각 예제는 실제 거래 흐름을 기반으로 작성되었으며, 기본적으로 **Dry run 모드**로 동작합니다.
Dry run 모드에서는 조회만 수행하고, 실제 주문/출금 등 쓰기 작업은 실행하지 않습니다.

---

## 빠르게 시작하기

처음이라면 아래 순서로 살펴보는 것을 추천합니다.

1. [`quotation_kr.ts`](./quotation_kr.ts) — 인증 없이 시세/체결/호가/WebSocket 예제를 빠르게 확인
2. [`indicators_kr.ts`](./indicators_kr.ts) — Quotation 데이터를 활용해 투자 지표 계산 흐름 이해
3. [`orders_kr.ts`](./orders_kr.ts) — 주문 생성, 조회, 취소 흐름을 Dry run으로 먼저 확인

### 인증이 필요 없는 예제

아래 예제는 API 키 없이 바로 실행할 수 있습니다.
- [`quotation_kr.ts`](./quotation_kr.ts)
- [`indicators_kr.ts`](./indicators_kr.ts)

### 인증이 필요한 예제

아래 예제는 Upbit API 키가 필요합니다.
- [`orders_kr.ts`](./orders_kr.ts)
- [`order_test_kr.ts`](./order_test_kr.ts)
- [`deposits_kr.ts`](./deposits_kr.ts)
- [`withdrawals_kr.ts`](./withdrawals_kr.ts)
- [`dca_kr.ts`](./dca_kr.ts)
- [`tp_sl_kr.ts`](./tp_sl_kr.ts)

### 사전 준비

```bash
# 의존성 설치
npm install

# Upbit API 키 발급 후 환경변수 설정
export UPBIT_ACCESS_KEY=<your-access-key>
export UPBIT_SECRET_KEY=<your-secret-key>
```

### 실행 전 알아두기

- **조회 중심으로 먼저 확인하고 싶다면** `quotation_kr.ts`, `indicators_kr.ts`부터 시작하세요.
- **실제 주문/출금이 가능한 예제를 볼 때는** 먼저 Dry run 모드로 동작 방식을 확인하세요.
- **`DRY_RUN=false`로 실행하는 경우** 주문, 출금, 자동 매매 관련 쓰기 작업이 실제로 발생할 수 있습니다.

---

## 예제 한눈에 보기

| 예제 | 용도 | 인증 | 기본 실행 특성 |
| --- | --- | --- | --- |
| [`quotation_kr.ts`](./quotation_kr.ts) | 시세/캔들/체결/호가/WebSocket 조회 | 불필요 | 안전한 조회 전용 |
| [`indicators_kr.ts`](./indicators_kr.ts) | RSI 등 투자 지표 계산 | 불필요 | 안전한 조회 전용 |
| [`orders_kr.ts`](./orders_kr.ts) | 주문 생성·조회·취소 흐름 | 필요 | 기본은 Dry run, 실제 주문 가능 |
| [`order_test_kr.ts`](./order_test_kr.ts) | 주문 생성 테스트 API로 주문 유형 전체 검증 (KRW) | 필요 | 항상 안전 — 실제 주문 없음 |
| [`deposits_kr.ts`](./deposits_kr.ts) | 입금 주소/내역 관리 | 필요 | 기본은 Dry run, 일부 작업은 실반영 가능 |
| [`withdrawals_kr.ts`](./withdrawals_kr.ts) | 출금 가능 정보/출금 흐름 | 필요 | 기본은 Dry run, 실제 출금은 주의 필요 |
| [`dca_kr.ts`](./dca_kr.ts) | 정기적 시장가 매수 자동화 | 필요 | 기본은 Dry run, 실제 주문 가능 |
| [`tp_sl_kr.ts`](./tp_sl_kr.ts) | 익절/손절 자동 매도 | 필요 | 기본은 Dry run, 실제 주문 가능 |

---

## 시나리오 예제 상세

### `quotation_kr.ts` — 시세 조회와 WebSocket 입문

인증 없이 사용할 수 있는 Quotation API 전반을 빠르게 익히기 좋은 예제입니다.
처음 SDK를 살펴보는 경우 가장 먼저 실행해 보기 좋습니다.

**포함 기능:**
- 페어(마켓) 목록 조회 및 유의 종목 필터링
- 현재가(Ticker) 조회 — 단일 / 복수 / 마켓 단위
- 캔들(OHLCV) 조회 — 분봉(5분), 일봉, 주봉, 월봉 / `to` 파라미터 활용
- 최근 체결 내역 조회 — `daysAgo` 파라미터 활용
- 호가(Orderbook) 조회
- WebSocket 실시간 구독 — 현재가, 호가, 1초봉 캔들

```bash
npx tsx examples/quotation_kr.ts
```

---

### `orders_kr.ts` — 주문 생성 및 관리

지정가 매수 주문의 생성부터 조회, 취소까지의 전체 흐름을 다룹니다.

**포함 기능:**
- 주문 가능 정보 확인 (수수료율, 최소 주문금액)
- 호가 단위(tick size) 조회 및 주문 가격 계산
- 지정가 매수 주문 생성 → 상태 조회 → 취소
- 보유 자산 확인 및 시장가 매도 가능 여부 점검
- 완료 주문 목록 조회

```bash
# Dry run (기본) — 조회만, 주문 없음
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/orders_kr.ts

# 실제 실행 — 지정가 매수 → 조회 → 취소
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/orders_kr.ts
```

---

### `order_test_kr.ts` — 주문 유형 전체 검증 (KRW, 주문 생성 테스트 API)

주문 생성 테스트 API를 사용하여 KRW 마켓에서 모든 주문 유형을 검증합니다.
주문 생성 테스트 API는 실제 주문과 동일한 검증 과정을 거치지만, 주문이 생성되지 않아 수수료 없이 안전하게 테스트할 수 있습니다. 응답으로 반환된 UUID는 주문 조회/취소에 사용할 수 없습니다.

**포함 기능:**
- 주문 가능 정보 확인 (수수료율, 최소 주문금액, 지원 주문 유형)
- 호가 단위(tick size) 기반 가격 반올림 처리 후 지정가 매수/매도
- 시장가 매수(price) / 시장가 매도(volume)
- 최유리 매수/매도 (IOC)
- 에러 검증 (존재하지 않는 마켓, 가격 누락)

```bash
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/order_test_kr.ts
```

---

### `deposits_kr.ts` — 입금 주소와 입금 내역 관리

입금 주소 관리부터 내역 조회까지 입금 관련 기능 전반을 다룹니다.

**포함 기능:**
- 입금 주소 목록 조회
- 특정 코인 입금 주소 조회 및 신규 생성
- 입금 가능 정보 확인 (입금 한도, 최소 입금액)
- 입금 내역 조회 — 목록 / UUID, TxID 기반 단건 조회
- 트래블룰(Travel Rule) 지원 거래소(VASP) 목록 조회

```bash
# Dry run (기본) — 조회만
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/deposits_kr.ts

# 실제 실행 — 입금 주소 생성 포함
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/deposits_kr.ts
```

---

### `withdrawals_kr.ts` — 출금 관리

출금 허용 주소 확인부터 실제 출금까지 출금 관련 기능 전반을 다룹니다.
실행 전에는 반드시 주소, 네트워크, 금액을 다시 확인하세요.

> **주의:** 출금은 취소할 수 없습니다. 실제 출금 실행 전 주소와 금액을 반드시 확인하세요.

**포함 기능:**
- 출금 허용 주소 목록 조회
- 입출금 서비스 상태 확인 (BTC, ETH, USDT 기준)
- 출금 가능 정보 조회 (출금 수수료, 최소 금액, 일일 한도)
- 출금 내역 조회 — 목록 / 단건
- 디지털 자산 출금 및 원화(KRW) 출금

```bash
# Dry run (기본) — 조회만
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/withdrawals_kr.ts

# 실제 실행 — 출금 가능 정보 조회 (실제 출금은 코드 수정 후 실행)
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/withdrawals_kr.ts
```

---

### `dca_kr.ts` — DCA 정기 매수 자동화

일정 금액을 반복 시장가 매수하는 DCA(Dollar Cost Averaging) 전략을 구현합니다.
주기적 매수 자동화를 어떻게 구성하는지 흐름 중심으로 살펴볼 수 있습니다.

> 이 예제는 서버(또는 스케줄러) 환경이 갖추어져 있음을 전제로 작성되었습니다.
> 지속적인 자동 실행 환경은 직접 구성해야 합니다.

**포함 기능:**
- 현재가 조회 및 매수 설정 확인
- 지정 횟수만큼 시장가 매수 반복
- 주문 체결 대기 및 상태 폴링
- 매수 결과 요약 (총 매수금액, 총 매수수량, 평균 단가)

```bash
# Dry run (기본) — 현재가 조회만, 주문 없음
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/dca_kr.ts

# 실제 실행
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/dca_kr.ts
```

---

### `tp_sl_kr.ts` — TP/SL 익절/손절 자동 매도

현재가를 폴링하여 목표가(익절) 또는 손절가에 도달하면 시장가 매도를 실행합니다.

> 이 예제는 서버(또는 스케줄러) 환경이 갖추어져 있음을 전제로 작성되었습니다.

**포함 기능:**
- 현재가 조회 및 TP/SL 가격 계산
  - Dry run: 현재가 기준
  - 실제 실행: 보유 자산의 평균 매수가 기준
- REST 폴링 방식 가격 모니터링 (1초 간격)
- 목표가 도달 시 시장가 매도 실행
- 체결 대기 및 결과 확인

```bash
# Dry run (기본) — 모니터링만, 주문 없음
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/tp_sl_kr.ts

# 실제 실행 — 평균 매수가 기준 자동 매도
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/tp_sl_kr.ts
```

---

### `indicators_kr.ts` — 투자 지표 산출

Quotation API 데이터를 활용하여 기술적 투자 지표를 계산합니다.

**포함 기능:**
- 24시간 누적 거래대금 상위 5개 페어 조회
- RSI(상대강도지수) 계산
  - 일봉 데이터 200개 기반
  - SMA 및 EMA 방식 비교
  - RSI 값 해석 (과매수 / 과매도 / 중립)

```bash
# 인증 불필요
npx tsx examples/indicators_kr.ts
```
