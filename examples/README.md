English | [한국어](./README_KR.md)

# Example Code

This directory contains examples that demonstrate the key features of the Upbit TypeScript SDK in scenario-based flows.

This directory contains scenario examples and generated per-endpoint examples.
Scenario examples that implement `DRY_RUN` skip their guarded write operations by default; read and order-test APIs still make real requests.
Generated examples in resource subdirectories, such as [`orders/`](./orders/), do not implement `DRY_RUN`. Running them sends requests to the corresponding APIs, including real order or withdrawal requests.

---

## Quick Start

If you are new, we recommend going through the examples in this order:

1. [`quotation.ts`](./quotation.ts) — Quickly explore market data, trades, orderbook, and WebSocket without authentication
2. [`indicators.ts`](./indicators.ts) — Learn how to calculate investment indicators using Quotation data
3. [`orders.ts`](./orders.ts) — Walk through order creation, lookup, and cancellation in Dry run first

### Examples that do not require authentication

The following examples can be run immediately without an API key:

- [`quotation.ts`](./quotation.ts)
- [`indicators.ts`](./indicators.ts)

### Examples that require authentication

The following examples require an Upbit API key:

- [`orders.ts`](./orders.ts)
- [`order_test.ts`](./order_test.ts)
- [`deposits.ts`](./deposits.ts)
- [`withdrawals.ts`](./withdrawals.ts)
- [`dca.ts`](./dca.ts)
- [`tp_sl.ts`](./tp_sl.ts)

### Prerequisites

```bash
# Install dependencies
npm install

# Issue an Upbit API key and set environment variables
export UPBIT_ACCESS_KEY=<your-access-key>
export UPBIT_SECRET_KEY=<your-secret-key>
```

### Before you run

- **To explore read-only behavior first**, start with `quotation.ts` and `indicators.ts`.
- **When reviewing examples that can place orders or make withdrawals**, verify the behavior in Dry run mode first.
- **When running with `DRY_RUN=false`**, write operations such as orders, withdrawals, and automated trading will actually execute.

---

## Example Overview

| Example                              | Purpose                                                   | Auth         | Default Behavior                                         |
| ------------------------------------ | --------------------------------------------------------- | ------------ | -------------------------------------------------------- |
| [`quotation.ts`](./quotation.ts)     | Market data / candles / trades / orderbook / WebSocket    | Not required | Safe read-only                                           |
| [`indicators.ts`](./indicators.ts)   | Calculate investment indicators such as RSI               | Not required | Safe read-only                                           |
| [`orders.ts`](./orders.ts)           | Order creation, lookup, and cancellation flow             | Required     | Dry run by default; real orders possible                 |
| [`order_test.ts`](./order_test.ts)   | Validate all order types via Order Creation Test API (SG) | Required     | Always safe — no real orders placed                      |
| [`deposits.ts`](./deposits.ts)       | Deposit address and history management                    | Required     | Dry run by default; some operations may have real effect |
| [`withdrawals.ts`](./withdrawals.ts) | Withdrawal info and withdrawal flow                       | Required     | Dry run by default; real withdrawals require caution     |
| [`dca.ts`](./dca.ts)                 | Automated recurring market-buy (DCA)                      | Required     | Dry run by default; real orders possible                 |
| [`tp_sl.ts`](./tp_sl.ts)             | Automated take-profit / stop-loss sell                    | Required     | Dry run by default; real orders possible                 |

---

## Scenario Examples in Detail

### `quotation.ts` — Market Data and WebSocket Primer

A quick introduction to the Quotation API, usable without authentication.
A great starting point if you are exploring the SDK for the first time.

**Covered features:**

- List tradable pairs (markets) and filter for caution-flagged tickers
- Fetch current price (ticker) — single, multiple, and per market
- Fetch candle (OHLCV) data — 5-minute, daily, weekly, monthly / using the `to` parameter
- Fetch recent trade history — using the `days_ago` parameter
- Fetch orderbook data
- WebSocket real-time subscription — ticker, orderbook, 1-second candles

```bash
npx tsx examples/quotation.ts
```

---

### `orders.ts` — Order Creation and Management

Covers the full flow from placing a limit buy order to looking it up and cancelling it.

**Covered features:**

- Check order availability (fee rate, minimum order amount)
- Fetch tick size and calculate order price
- Place a limit buy order → check status → cancel
- Check holdings and verify market sell eligibility
- List completed orders

```bash
# Dry run (default) — read-only, no orders placed
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/orders.ts

# Live run — limit buy → lookup → cancel
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/orders.ts
```

---

### `order_test.ts` — Order Type Validation (SG, Order Creation Test API)

Validates all order types against the SG (Singapore) environment using the Order Creation Test API.
The Order Creation Test API performs the same validation as a real order but does not create an actual order — no fees are charged and the returned UUID cannot be used for lookups or cancellations.

**Covered features:**

- Check order availability (fee rate, minimum order amount, supported order types)
- Limit buy/sell with prices rounded down to the tick size
- Market buy (price) / market sell (volume)
- Best buy/sell with IOC time-in-force
- Error handling validation (invalid market, missing price)

> **Note:** SGD-BTC is used as the default market. SGD + USDT markets are only available in the SG environment.

```bash
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/order_test.ts
```

---

### `deposits.ts` — Deposit Address and History Management

Covers the full range of deposit-related features, from managing deposit addresses to reviewing history.

**Covered features:**

- List deposit addresses
- Look up and generate a deposit address for a specific coin
- Check deposit availability (deposit limits, minimum deposit amount)
- Fetch deposit history — list view / single lookup by UUID or TxID
- List Travel Rule-supported exchanges (VASPs)

```bash
# Dry run (default) — read-only
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/deposits.ts

# Live run — includes deposit address generation
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/deposits.ts
```

---

### `withdrawals.ts` — Withdrawal Management

Covers the full range of withdrawal-related features, from checking allowed addresses to executing a withdrawal.
Always double-check the address, network, and amount before running.

> **Warning:** Withdrawals cannot be reversed. Always verify the address and amount before executing a real withdrawal.

**Covered features:**

- List allowed withdrawal addresses
- Check deposit/withdrawal service status (BTC, ETH, USDT)
- Fetch withdrawal availability (fee, minimum amount, daily limit)
- Fetch withdrawal history — list view / single lookup
- Digital asset withdrawal (KRW withdrawal is demonstrated in the KR scenario)

```bash
# Dry run (default) — read-only
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/withdrawals.ts

# Live run — fetches withdrawal availability (actual withdrawal requires code modification)
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/withdrawals.ts
```

---

When `DRY_RUN=false`, the KR withdrawal scenario ([`withdrawals_kr.ts`](./withdrawals_kr.ts)) can request a KRW withdrawal using the default amount of 10,000 KRW and `kakao` authentication without editing the code. Digital asset withdrawals require an actual withdrawal address.

### `dca.ts` — DCA Automated Recurring Buy

Implements a Dollar Cost Averaging (DCA) strategy that repeatedly buys a fixed amount at market price.
Useful for understanding how to structure a periodic buy automation.

> This example assumes a server or scheduler environment is already set up.
> You must configure a persistent automated execution environment yourself.

**Covered features:**

- Fetch current price and verify buy configuration
- Repeat market buy for a specified number of times
- Wait for order fill and poll for status
- Summarize buy results (total spent, total quantity, average price)

```bash
# Dry run (default) — fetches current price only, no orders placed
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/dca.ts

# Live run
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/dca.ts
```

---

### `tp_sl.ts` — Take-Profit / Stop-Loss Auto Sell

Polls the current price and executes a market sell when the target price (take-profit) or stop-loss price is reached.

> This example assumes a server or scheduler environment is already set up.

**Covered features:**

- Fetch current price and calculate TP/SL prices
  - Dry run: based on current market price
  - Live run: based on average buy price of held assets
- Price monitoring via REST polling (1-second interval)
- Execute market sell when target price is reached
- Wait for fill and confirm result

```bash
# Dry run (default) — monitoring only, no orders placed
UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/tp_sl.ts

# Live run — auto sell based on average buy price
DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/tp_sl.ts
```

---

### `indicators.ts` — Investment Indicator Calculation

Calculates technical investment indicators using data from the Quotation API.

**Covered features:**

- Sort all SGD pairs by 24-hour cumulative trading value
- RSI (Relative Strength Index) calculation
  - Based on 200 daily candles
  - Wilder smoothing after initialization with a simple average
  - RSI interpretation (overbought / oversold / neutral)

```bash
# No authentication required
npx tsx examples/indicators.ts
```
