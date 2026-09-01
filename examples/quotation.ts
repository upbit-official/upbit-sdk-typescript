/**
 * Quotation Scenario (SG — Singapore).
 *
 * Demonstrates how to query market data using the Upbit Quotation API
 * on the Singapore (SG) environment.
 *   - List available markets (SGD / USDT pairs only)
 *   - Get ticker (current price) — single/multiple/by quote
 *   - Get candles (OHLCV) — minutes/days/weeks/months, to parameter
 *   - Get recent trades (including days_ago)
 *   - Get orderbook
 *   - Subscribe to real-time data via WebSocket (ticker/orderbook/candle)
 *
 * The Quotation API does not require authentication.
 *
 * NOTE: SG has only ~10 markets (SGD + USDT) and very sparse trade data.
 *       Some queries may return fewer results than expected.
 *
 * Usage:
 *     npx tsx examples/quotation.ts
 */

import Upbit from '@upbit-official/upbit-sdk';
import type { ConnectPublicServerEvent } from '@upbit-official/upbit-sdk/resources/ws-public/ws-public';

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

// ---------------------------------------------------------------------------
// 1. List Markets
// ---------------------------------------------------------------------------

async function listMarkets(client: Upbit): Promise<void> {
  _divider('1. List Markets');

  const markets = await client.tradingPairs.list();
  console.log(`  Total markets: ${markets.length}\n`);

  // SG markets have no korean_name — use english_name only
  console.log(`  ${'Market'.padEnd(14)} English Name`);
  console.log(`  ${'-'.repeat(40)}`);
  for (const m of markets.slice(0, 10)) {
    console.log(`  ${m.market.padEnd(14)} ${m.english_name}`);
  }

  // Filter caution markets (market_warning == "CAUTION")
  const marketsDetail = await client.tradingPairs.list({ is_details: true });
  const warnings = marketsDetail.filter((m) => m.market_warning === 'CAUTION');
  console.log(`\n  Caution markets: ${warnings.length}`);
}

// ---------------------------------------------------------------------------
// 2. Get Ticker
// ---------------------------------------------------------------------------

async function getTicker(client: Upbit): Promise<void> {
  _divider('2. Get Ticker (Current Price)');

  // Single market
  const tickers = await client.tickers.listByTradingPairs({ markets: 'SGD-BTC' });
  const t = tickers[0]!;
  console.log(`  Market:        ${t.market}`);
  console.log(
    `  Price:         ${parseFloat(t.trade_price)
      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .padStart(12)} SGD`,
  );
  console.log(
    `  24h Volume:    ${parseFloat(t.acc_trade_price_24h)
      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .padStart(12)} SGD`,
  );
  const changeRate = parseFloat(t.signed_change_rate) * 100;
  console.log(`  Change Rate:   ${changeRate >= 0 ? '+' : ''}${changeRate.toFixed(2)}%`);

  // Multiple markets (SGD-BTC + SGD-XRP — no SGD-ETH on SG)
  console.log();
  const tickers2 = await client.tickers.listByTradingPairs({ markets: 'SGD-BTC,SGD-XRP' });
  for (const tk of tickers2) {
    console.log(
      `  ${tk.market.padEnd(14)} Price: ${parseFloat(tk.trade_price)
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
  }

  // All tickers by quote currency
  console.log();
  const sgdTickers = await client.tickers.listByQuoteCurrencies({ quote_currencies: 'SGD' });
  console.log(`  SGD market tickers: ${sgdTickers.length}`);
}

// ---------------------------------------------------------------------------
// 3. Get Candles
// ---------------------------------------------------------------------------

async function getCandles(client: Upbit): Promise<void> {
  _divider('3. Get Candles');

  // 5-minute candles (SG uses UTC — candle_date_time_kst is None)
  const candles = await client.candles.listMinutes(5, {
    market: 'SGD-BTC',
    count: 3,
  });
  console.log('  [5-min candles]');
  if (!candles.length) {
    console.log('  No candle data available.');
  } else {
    console.log(
      `  ${'Time (UTC)'.padEnd(22)} ${'Open'.padStart(12)} ${'Close'.padStart(12)} ${'Volume'.padStart(14)}`,
    );
    console.log(`  ${'-'.repeat(64)}`);
    for (const c of candles) {
      console.log(
        `  ${(c.candle_date_time_utc ?? '').padEnd(22)}` +
          ` ${parseFloat(c.opening_price)
            .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            .padStart(12)}` +
          ` ${parseFloat(c.trade_price)
            .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            .padStart(12)}` +
          ` ${parseFloat(c.candle_acc_trade_volume).toFixed(4).padStart(14)}`,
      );
    }
  }

  // Using 'to' parameter for specific time range
  console.log();
  const candlesTo = await client.candles.listMinutes(1, {
    market: 'SGD-BTC',
    to: '2025-01-01T00:00:00Z',
    count: 1,
  });
  console.log('  [to parameter — 1-min candle before 2025-01-01]');
  if (candlesTo.length) {
    const c = candlesTo[0]!;
    console.log(
      `  ${c.candle_date_time_utc}  Close: ${parseFloat(c.trade_price)
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)}`,
    );
  } else {
    console.log('  No data for specified time range.');
  }

  // Daily candles
  console.log();
  const days = await client.candles.listDays({ market: 'SGD-BTC', count: 3 });
  console.log('  [Daily candles]');
  if (days.length) {
    for (const c of days) {
      console.log(
        `  ${(c.candle_date_time_utc ?? '').slice(0, 10)}  Close: ${parseFloat(c.trade_price)
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(12)}`,
      );
    }
  } else {
    console.log('  No daily candle data available.');
  }

  // Weekly candles
  console.log();
  const weeks = await client.candles.listWeeks({ market: 'SGD-BTC', count: 3 });
  console.log('  [Weekly candles]');
  if (weeks.length) {
    for (const c of weeks) {
      console.log(
        `  ${(c.candle_date_time_utc ?? '').slice(0, 10)}  Close: ${parseFloat(c.trade_price)
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(12)}`,
      );
    }
  } else {
    console.log('  No weekly candle data available.');
  }

  // Monthly candles
  console.log();
  const months = await client.candles.listMonths({ market: 'SGD-BTC', count: 3 });
  console.log('  [Monthly candles]');
  if (months.length) {
    for (const c of months) {
      console.log(
        `  ${(c.candle_date_time_utc ?? '').slice(0, 10)}  Close: ${parseFloat(c.trade_price)
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(12)}`,
      );
    }
  } else {
    console.log('  No monthly candle data available.');
  }
}

// ---------------------------------------------------------------------------
// 4. Get Recent Trades
// ---------------------------------------------------------------------------

async function getTrades(client: Upbit): Promise<void> {
  _divider('4. Recent Trades');

  // SG has very sparse trade data — results may be empty
  const trades = await client.trades.list({ market: 'SGD-BTC', count: 5 });
  if (!trades.length) {
    console.log('  No recent trades found. SG markets have very low volume.');
    return;
  }

  console.log(
    `  ${'Time (UTC)'.padEnd(20)} ${'Side'.padStart(4)} ${'Price'.padStart(12)} ${'Volume'.padStart(14)}`,
  );
  console.log(`  ${'-'.repeat(54)}`);
  for (const t of trades) {
    const side = t.ask_bid === 'BID' ? 'BUY' : 'SELL';
    console.log(
      `  ${t.trade_date_utc} ${(t.trade_time_utc ?? '').padEnd(9)}` +
        ` ${side.padStart(4)}` +
        ` ${parseFloat(t.trade_price)
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(12)}` +
        ` ${parseFloat(t.trade_volume).toFixed(8).padStart(14)}`,
    );
  }

  // days_ago parameter for past day trades (1-7 days ago)
  console.log();
  const tradesAgo = await client.trades.list({ market: 'SGD-BTC', days_ago: 1, count: 3 });
  console.log('  [Trades from 1 day ago]');
  if (!tradesAgo.length) {
    console.log('  No trades found for 1 day ago.');
  } else {
    for (const t of tradesAgo) {
      const side = t.ask_bid === 'BID' ? 'BUY' : 'SELL';
      console.log(
        `  ${t.trade_date_utc} ${(t.trade_time_utc ?? '').padEnd(9)} ${side.padStart(4)} ${parseFloat(
          t.trade_price,
        )
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(12)}`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 5. Get Orderbook
// ---------------------------------------------------------------------------

async function getOrderbook(client: Upbit): Promise<void> {
  _divider('5. Orderbook');

  const orderbooks = await client.orderbooks.list({ markets: 'SGD-BTC' });
  const ob = orderbooks[0]!;

  console.log(`  Total Ask Size: ${parseFloat(ob.total_ask_size).toFixed(8)}`);
  console.log(`  Total Bid Size: ${parseFloat(ob.total_bid_size).toFixed(8)}`);
  console.log();

  console.log(
    `  ${'Ask Price'.padStart(12)} ${'Ask Size'.padStart(14)}   ${'Bid Price'.padStart(
      12,
    )} ${'Bid Size'.padStart(14)}`,
  );
  console.log(`  ${'-'.repeat(58)}`);
  for (const u of ob.orderbook_units.slice(0, 5)) {
    console.log(
      `  ${parseFloat(u.ask_price)
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} ${parseFloat(u.ask_size).toFixed(8).padStart(14)}` +
        `   ${parseFloat(u.bid_price)
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(12)} ${parseFloat(u.bid_size).toFixed(8).padStart(14)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 6. WebSocket Real-time Ticker
// ---------------------------------------------------------------------------

async function subscribeWsTicker(client: Upbit): Promise<void> {
  _divider('6. WebSocket Real-time Ticker');

  console.log('  Receiving real-time ticker (3 events):');
  let i = 0;
  for await (const event of client.wsStream.ticker(['SGD-BTC'])) {
    const e = event as ConnectPublicServerEvent.Ticker;
    const price = parseFloat(e.trade_price!).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const change = parseFloat(e.signed_change_rate!) * 100;
    console.log(
      `  [${i + 1}] ${e.code}` +
        `  Price: ${price.padStart(12)}` +
        `  Change: ${change >= 0 ? '+' : ''}${change.toFixed(2)}%`,
    );
    if (++i >= 3) break;
  }
}

// ---------------------------------------------------------------------------
// 7. WebSocket Real-time Orderbook
// ---------------------------------------------------------------------------

async function subscribeWsOrderbook(client: Upbit): Promise<void> {
  _divider('7. WebSocket Real-time Orderbook');

  let received = false;
  for await (const event of client.wsStream.orderbook(['SGD-BTC'])) {
    const e = event as ConnectPublicServerEvent.Orderbook;
    const units = e.orderbook_units ?? [];
    const best = units[0];
    console.log(`  Market:    ${e.code}`);
    console.log(
      `  Best Ask:  ${parseFloat(best?.ask_price ?? '0')
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)}`,
    );
    console.log(
      `  Best Bid:  ${parseFloat(best?.bid_price ?? '0')
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)}`,
    );
    received = true;
    if (received) break;
  }
}

// ---------------------------------------------------------------------------
// 8. WebSocket Real-time Candle
// ---------------------------------------------------------------------------

async function subscribeWsCandle(client: Upbit): Promise<void> {
  _divider('8. WebSocket Real-time Candle (1s)');

  let i = 0;
  for await (const event of client.wsStream.candle(['SGD-BTC'], { interval: '1s' })) {
    const e = event as ConnectPublicServerEvent.WsCandleResponse;
    const open = parseFloat(e.opening_price!).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const close = parseFloat(e.trade_price!).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    console.log(`  [${i + 1}] ${e.code}` + `  Open: ${open.padStart(12)}` + `  Close: ${close.padStart(12)}`);
    if (++i >= 3) break;
  }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit({ environment: 'sg' });

  await listMarkets(client);
  await getTicker(client);
  await getCandles(client);
  await getTrades(client);
  await getOrderbook(client);
  await subscribeWsTicker(client);
  await subscribeWsOrderbook(client);
  await subscribeWsCandle(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  Quotation scenario completed (SG)');
  console.log('='.repeat(60));
  console.log('\n  * This example is for educational purposes only.');
  console.log('    Use at your own risk for actual trading.');
}

main().catch(console.error);
