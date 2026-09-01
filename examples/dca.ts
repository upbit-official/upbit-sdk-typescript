/**
 * DCA (Dollar-Cost Averaging) Auto Market Buy Scenario (SG — Singapore).
 *
 * Periodically purchases a fixed amount at market price using the Upbit Exchange API.
 *   - Current price query and buy configuration
 *   - Repeated market buy orders at a fixed interval
 *   - Summary of results (total spent, total volume, average price)
 *
 * * Server notice: DCA strategies require the bot to run continuously.
 *   You must set up your own server or scheduler.
 *   This example assumes a server environment is already in place.
 *
 * * Order acceptance notice: Execution of this code does not guarantee
 *   that orders will be accepted. Orders may be rejected due to
 *   maintenance, network errors, etc. Separate error handling is required.
 *
 * NOTE: SG has only SGD + USDT markets. SGD-BTC is used as the default market.
 *       Trade data is very sparse — orderbook may have low liquidity.
 *
 * Dry run (default):
 *     Fetches current price only. No orders placed.
 *     Safe to run immediately for testing.
 *
 * Live execution (DRY_RUN=false):
 *     Checks balance, then executes real market buy orders.
 *     Requires sufficient SGD balance.
 *
 * Usage:
 *     # Dry run (default) — monitoring only, no orders
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/dca.ts
 *
 *     # Live execution — real market buy
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/dca.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const MARKET = 'SGD-BTC';
const BUY_AMOUNT = '1'; // Amount per round (SGD)
const TOTAL_ROUNDS = 3; // Total rounds
const INTERVAL = 5; // Interval between rounds (seconds)

// Set DRY_RUN=false to enable real order execution
const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';

const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

interface BuyResult {
  round: number;
  spent: number;
  volume: number;
  success: boolean;
}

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
// 1. Preflight Check + DCA Setup
// ---------------------------------------------------------------------------

async function setup(client: Upbit): Promise<void> {
  const modeLabel = DRY_RUN ? 'DRY RUN' : 'LIVE';
  _divider(`1. DCA Setup [${modeLabel}]`);

  const current = await _currentPrice(client);
  const totalNeeded = parseFloat(BUY_AMOUNT) * TOTAL_ROUNDS;

  if (DRY_RUN) {
    console.log(
      `  Current:    ${current
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
  } else {
    const fiat = MARKET.split('-')[0]!;
    let accounts;
    try {
      accounts = await client.accounts.list();
    } catch (e) {
      console.error(`  [ERROR] Account query failed (check API keys): ${e}`);
      process.exit(1);
    }

    const fiatAccount = accounts.find((a) => a.currency === fiat);
    const available = fiatAccount ? parseFloat(fiatAccount.balance) : 0;

    if (available < totalNeeded) {
      console.error(
        `  [ERROR] ${fiat} balance (${available.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}) is less than ` +
          `total needed (${totalNeeded.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}).`,
      );
      process.exit(1);
    }

    console.log(
      `  Current:    ${current
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
    console.log(
      `  ${fiat} Balance: ${available
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
  }

  console.log(`  Market:     ${MARKET}`);
  console.log(
    `  Per Round:  ${parseFloat(BUY_AMOUNT)
      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .padStart(12)} SGD`,
  );
  console.log(`  Rounds:     ${TOTAL_ROUNDS}`);
  console.log(`  Interval:   ${INTERVAL}s`);
  console.log(
    `  Total:      ${totalNeeded
      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .padStart(12)} SGD`,
  );
  if (DRY_RUN) {
    console.log('\n  * Dry run mode: no orders will be placed.');
  }
}

// ---------------------------------------------------------------------------
// 2. DCA Buy Execution
// ---------------------------------------------------------------------------

async function executeDca(client: Upbit): Promise<BuyResult[]> {
  _divider('2. DCA Buy Execution');

  if (DRY_RUN) {
    console.log('  [SKIPPED] Dry run mode — no order placed.\n');
    for (let r = 1; r <= TOTAL_ROUNDS; r++) {
      const current = await _currentPrice(client);
      const estVolume = parseFloat(BUY_AMOUNT) / current;
      console.log(
        `  [${r}/${TOTAL_ROUNDS}] Price: ${current
          .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          .padStart(12)} SGD` + `  (est. volume: ${estVolume.toFixed(8)})`,
      );
      if (r < TOTAL_ROUNDS) {
        await sleep(INTERVAL);
      }
    }
    return [];
  }

  const results: BuyResult[] = [];
  for (let r = 1; r <= TOTAL_ROUNDS; r++) {
    console.log(`\n  [${r}/${TOTAL_ROUNDS}] Market buy (${BUY_AMOUNT} SGD) ...`);

    let result: BuyResult;
    try {
      result = await _executeSingleBuy(client, r);
    } catch (e) {
      console.log(`  [ERROR] Order processing error: ${e}`);
      result = { round: r, spent: 0, volume: 0, success: false };
    }

    results.push(result);

    if (r < TOTAL_ROUNDS) {
      if (result.success) {
        console.log(`  Next buy in ${INTERVAL}s...`);
      }
      await sleep(INTERVAL);
    }
  }

  return results;
}

async function _executeSingleBuy(client: Upbit, r: number): Promise<BuyResult> {
  const order = await client.orders.create({
    market: MARKET,
    side: 'bid',
    ord_type: 'price',
    price: BUY_AMOUNT,
  });
  console.log(`  UUID:   ${order.uuid}`);
  console.log(`  State:  ${order.state}`);

  // Wait for execution
  let info = order;
  let timedOut = true;
  for (let i = 0; i < 20; i++) {
    info = await client.orders.retrieve({ uuid: order.uuid });
    if (info.state === 'done' || info.state === 'cancel') {
      timedOut = false;
      break;
    }
    await sleep(0.5);
  }

  if (timedOut) {
    console.log(`  [WARN] Polling timeout (state: ${info.state})`);
    return { round: r, spent: 0, volume: 0, success: false };
  }

  if (info.state === 'done' && info.trades) {
    let spent = 0;
    let volume = 0;
    for (const t of info.trades) {
      if (t.funds) spent += parseFloat(t.funds);
      if (t.volume) volume += parseFloat(t.volume);
    }
    const avgPrice = volume > 0 ? spent / volume : 0;
    console.log(
      `  Spent:  ${spent
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
    console.log(`  Volume: ${volume.toFixed(8)}`);
    console.log(
      `  Price:  ${avgPrice
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
    return { round: r, spent, volume, success: true };
  }

  console.log(`  State:  ${info.state}`);
  return { round: r, spent: 0, volume: 0, success: false };
}

// ---------------------------------------------------------------------------
// 3. Buy Summary
// ---------------------------------------------------------------------------

function showSummary(results: BuyResult[]): void {
  _divider('3. Buy Summary');

  if (!results.length) {
    console.log('  No results (Dry run mode)');
    return;
  }

  const successes = results.filter((r) => r.success);
  const failures = results.filter((r) => !r.success);

  if (successes.length) {
    const totalSpent = successes.reduce((sum, r) => sum + r.spent, 0);
    const totalVolume = successes.reduce((sum, r) => sum + r.volume, 0);
    const avgPrice = totalVolume > 0 ? totalSpent / totalVolume : 0;

    console.log(`  Successes:  ${successes.length}/${results.length}`);
    console.log(
      `  Total Spent:  ${totalSpent
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
    console.log(`  Total Volume: ${totalVolume.toFixed(8)}`);
    console.log(
      `  Avg Price:    ${avgPrice
        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        .padStart(12)} SGD`,
    );
  } else {
    console.log('  No successful buys.');
  }

  if (failures.length) {
    console.log(`  Failures:   ${failures.length}`);
  }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit({ environment: 'sg' });

  await setup(client);

  const results = await executeDca(client);

  showSummary(results);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  DCA scenario completed (SG)');
  console.log('='.repeat(60));
  console.log('\n  * This example is for educational purposes only.');
  console.log('    Use at your own risk for actual trading.');
}

main().catch(console.error);
