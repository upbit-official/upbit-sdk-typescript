/**
 * Indicators Scenario (SG — Singapore).
 *
 * Demonstrates how to calculate market indicators using the Upbit Quotation API
 * on the Singapore (SG) environment.
 *   - Top markets by 24h accumulated trade volume (SGD)
 *   - RSI (Relative Strength Index) calculation
 *
 * The Quotation API does not require authentication.
 *
 * NOTE: SG has only ~6 SGD markets and very sparse trade data.
 *       RSI calculation may not have enough historical candles.
 *
 * Usage:
 *     npx tsx examples/indicators.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

// ---------------------------------------------------------------------------
// 1. Top Markets by 24h Trade Volume (SGD)
// ---------------------------------------------------------------------------

async function topByTradeVolume(client: Upbit): Promise<void> {
  _divider('1. Top Markets by 24h Trade Volume (SGD)');

  const tickers = await client.tickers.listByQuoteCurrencies({ quote_currencies: 'SGD' });

  const ranked = [...tickers].sort(
    (a, b) => parseFloat(b.acc_trade_price_24h) - parseFloat(a.acc_trade_price_24h),
  );

  function fmtShort(value: number): string {
    if (value >= 1_000_000_000) return `~${(value / 1_000_000_000).toFixed(1)}B`;
    if (value >= 1_000_000) return `~${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `~${Math.floor(value / 1_000).toLocaleString()}K`;
    return value.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }

  console.log(`  SGD markets: ${ranked.length} total\n`);
  console.log(`  ${'Market'.padEnd(14)} ${'Price'.padStart(12)} ${'24h Volume (SGD)'.padStart(18)}  Short`);
  console.log(`  ${'-'.repeat(58)}`);
  for (const t of ranked) {
    const price = parseFloat(t.trade_price);
    const acc = parseFloat(t.acc_trade_price_24h);
    console.log(
      `  ${t.market.padEnd(14)}` +
        ` ${price
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(12)}` +
        ` ${acc
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(18)}` +
        `  (${fmtShort(acc)})`,
    );
  }
}

// ---------------------------------------------------------------------------
// 2. RSI (Relative Strength Index)
// ---------------------------------------------------------------------------

async function calculateRsi(client: Upbit, market: string = 'SGD-BTC', period: number = 14): Promise<void> {
  _divider(`2. RSI Calculation (${market}, ${period}-day)`);

  // Fetch daily candles (returned newest first -> reverse to ascending)
  const candlesRaw = await client.candles.listDays({ market, count: 200 });
  const candles = [...candlesRaw].reverse();

  if (candles.length < period + 1) {
    console.log(`  Insufficient data: need at least ${period + 1} candles (got ${candles.length})`);
    console.log('  SG markets may not have enough historical data for RSI.');
    return;
  }

  // Separate gains and losses
  const gains: number[] = [];
  const losses: number[] = [];
  for (const c of candles) {
    const change = parseFloat(c.change_price);
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }

  // Initial average (SMA)
  let au = gains.slice(0, period).reduce((s, v) => s + v, 0) / period;
  let ad = losses.slice(0, period).reduce((s, v) => s + v, 0) / period;

  // Exponential moving average style update (Wilder smoothing)
  for (let i = period; i < gains.length; i++) {
    au = (au * (period - 1) + gains[i]!) / period;
    ad = (ad * (period - 1) + losses[i]!) / period;
  }

  // RS & RSI
  let rsStr: string;
  let rsiVal: number;
  if (ad === 0) {
    rsStr = 'INF';
    rsiVal = 100;
  } else {
    const rsVal = au / ad;
    rsiVal = 100 - 100 / (1 + rsVal);
    rsStr = rsVal.toFixed(4);
  }

  const auStr = au.toFixed(4);
  const adStr = ad.toFixed(4);
  const rsiStr = rsiVal.toFixed(4);

  // SG uses UTC only (candle_date_time_kst is None)
  console.log(
    `  Data range: ${(candles[0]!.candle_date_time_utc ?? '').slice(0, 10)} ~ ${(
      candles[candles.length - 1]!.candle_date_time_utc ?? ''
    ).slice(0, 10)}`,
  );
  console.log(`  Candles used: ${candles.length}`);
  console.log();
  console.log(`  AU (Avg Gain):    ${auStr}`);
  console.log(`  AD (Avg Loss):    ${adStr}`);
  console.log(`  RS:               ${rsStr}`);
  console.log(`  RSI:              ${rsiStr}`);
  console.log();

  if (rsiVal >= 70) {
    console.log('  Interpretation: Overbought zone (RSI >= 70)');
  } else if (rsiVal <= 30) {
    console.log('  Interpretation: Oversold zone (RSI <= 30)');
  } else {
    console.log('  Interpretation: Neutral zone (30 < RSI < 70)');
  }

  console.log();
  console.log('  * RSI is an auxiliary indicator and should not be the sole basis for trading decisions.');
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit({ environment: 'sg' });

  await topByTradeVolume(client);
  await calculateRsi(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  Indicators scenario completed (SG)');
  console.log('='.repeat(60));
  console.log('\n  * This example is for educational purposes only.');
  console.log('    Use at your own risk for actual trading.');
}

main().catch(console.error);
