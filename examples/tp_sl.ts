/**
 * TP/SL (Take-Profit / Stop-Loss) Auto-Sell Scenario (SG — Singapore).
 *
 * Polls the current price via the Upbit Exchange API and executes a market sell
 * when the take-profit or stop-loss target is reached.
 *   - Current price query and TP/SL price calculation
 *   - Price monitoring (REST polling)
 *   - Market sell execution
 *
 * Upbit does not support stop/limit (reservation) orders, so this is
 * implemented as client-side polling.
 *
 * NOTE: SG has only SGD + USDT markets. SGD-BTC is used as the default market.
 *       Trade data is very sparse — orderbook may have low liquidity.
 *
 * Dry run (default):
 *     Uses current price as baseline. No orders placed.
 *     Safe to run immediately for testing.
 *
 * Live execution (DRY_RUN=false):
 *     Uses average buy price as baseline. Executes real sell orders.
 *     Requires holding the asset.
 *
 * Usage:
 *     # Dry run (default) — monitoring only, no orders
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/tp_sl.ts
 *
 *     # Live execution — avg buy price baseline, real sell
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/tp_sl.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const MARKET = 'SGD-BTC';
const SELL_VOLUME = '0.0001';
const TP_PERCENT = 3; // Take-profit: +3%
const SL_PERCENT = 2; // Stop-loss: -2%
const POLL_INTERVAL = 1; // Polling interval (seconds)
const MAX_POLLS = 10; // Max polls (10 seconds)

// Set DRY_RUN=false to enable real order execution
const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';

const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

async function _currentPrice(client: Upbit): Promise<number> {
  const tickers = await client.tickers.listByTradingPairs({ markets: MARKET });
  return parseFloat(tickers[0]!.trade_price);
}

// ---------------------------------------------------------------------------
// 1. Preflight Check + TP/SL Setup
// ---------------------------------------------------------------------------

async function setup(client: Upbit): Promise<{ tpPrice: number; slPrice: number }> {
  const modeLabel = DRY_RUN ? 'DRY RUN' : 'LIVE';
  _divider(`1. TP/SL Setup [${modeLabel}]`);

  const current = await _currentPrice(client);
  let basePrice: number;

  if (DRY_RUN) {
    basePrice = current;
    console.log(
      `  Baseline:   ${basePrice
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD (current)`,
    );
  } else {
    const coin = MARKET.split('-')[1]!;
    let accounts;
    try {
      accounts = await client.accounts.list();
    } catch (e) {
      console.error(`  [ERROR] Account query failed (check API keys): ${e}`);
      process.exit(1);
    }

    const target = accounts.find((a) => a.currency === coin);
    if (!target || parseFloat(target.balance) === 0) {
      console.error(`  [ERROR] No ${coin} balance found.`);
      process.exit(1);
    }

    const balance = parseFloat(target.balance);
    if (balance < parseFloat(SELL_VOLUME)) {
      console.error(
        `  [ERROR] ${coin} balance (${balance.toFixed(8)}) is less than sell volume (${SELL_VOLUME}).`,
      );
      process.exit(1);
    }

    basePrice = parseFloat(target.avg_buy_price);
    console.log(`  Balance:    ${coin} ${balance.toFixed(8)}`);
    console.log(
      `  Baseline:   ${basePrice
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD (avg buy price)`,
    );
    console.log(
      `  Current:    ${current
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
  }

  const tpPrice = basePrice * (1 + TP_PERCENT / 100);
  const slPrice = basePrice * (1 - SL_PERCENT / 100);

  console.log(`  Market:     ${MARKET}`);
  console.log(`  Volume:     ${SELL_VOLUME}`);
  console.log(
    `  TP Price:   ${tpPrice
      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .padStart(12)} SGD (+${TP_PERCENT}%)`,
  );
  console.log(
    `  SL Price:   ${slPrice
      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .padStart(12)} SGD (-${SL_PERCENT}%)`,
  );
  console.log(`  Polling:    ${POLL_INTERVAL}s x ${MAX_POLLS} max`);
  if (DRY_RUN) {
    console.log('\n  * Dry run mode: no orders will be placed.');
  }

  return { tpPrice, slPrice };
}

// ---------------------------------------------------------------------------
// 2. Price Monitoring
// ---------------------------------------------------------------------------

async function monitorPrice(
  client: Upbit,
  tpPrice: number,
  slPrice: number,
): Promise<'tp' | 'sl' | 'timeout'> {
  _divider('2. Price Monitoring');

  for (let poll = 1; poll <= MAX_POLLS; poll++) {
    const current = await _currentPrice(client);

    const priceStr = current
      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .padStart(12);
    process.stdout.write(`  [${String(poll).padStart(3)}/${MAX_POLLS}] Price: ${priceStr} SGD`);

    if (current >= tpPrice) {
      console.log('  -> TP reached!');
      return 'tp';
    }
    if (current <= slPrice) {
      console.log('  -> SL reached!');
      return 'sl';
    }

    console.log();

    if (poll < MAX_POLLS) {
      await sleep(POLL_INTERVAL);
    }
  }

  console.log(`\n  Max polls (${MAX_POLLS}) reached.`);
  return 'timeout';
}

// ---------------------------------------------------------------------------
// 3. Market Sell Execution
// ---------------------------------------------------------------------------

async function executeSell(client: Upbit, trigger: 'tp' | 'sl'): Promise<void> {
  const label = trigger === 'tp' ? 'Take-Profit' : 'Stop-Loss';
  _divider(`3. Sell Execution (trigger: ${label})`);

  if (DRY_RUN) {
    console.log('  [SKIPPED] Dry run mode — no order placed.');
    return;
  }

  const order = await client.orders.create({
    market: MARKET,
    side: 'ask',
    ord_type: 'market',
    volume: SELL_VOLUME,
  });
  console.log('  Order Created');
  console.log(`  UUID:   ${order.uuid}`);
  console.log(`  State:  ${order.state}`);

  // Wait for execution
  let info = order;
  for (let i = 0; i < 20; i++) {
    info = await client.orders.retrieve({ uuid: order.uuid });
    if (info.state === 'done' || info.state === 'cancel') {
      break;
    }
    await sleep(0.5);
  }

  console.log(`  Final State:     ${info.state}`);
  console.log(`  Executed Volume: ${info.executed_volume}`);
  if (info.trades) {
    let total = 0;
    for (const t of info.trades) {
      if (t.funds) total += parseFloat(t.funds);
    }
    console.log(
      `  Executed Amount: ${total
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
  }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit({ environment: 'sg' });

  const { tpPrice, slPrice } = await setup(client);

  const trigger = await monitorPrice(client, tpPrice, slPrice);

  if (trigger === 'timeout') {
    console.log('\n  Timeout — no sell executed.');
  } else {
    await executeSell(client, trigger);
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log('  TP/SL scenario completed (SG)');
  console.log('='.repeat(60));
  console.log('\n  * This example is for educational purposes only.');
  console.log('    Use at your own risk for actual trading.');
}

main().catch(console.error);
