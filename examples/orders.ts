/**
 * Order Management Scenario (SG — Singapore).
 *
 * Demonstrates how to create and manage orders using the Upbit Exchange API
 * on the Singapore (SG) environment.
 *   - Check order conditions
 *   - Place a limit buy order -> query -> cancel
 *   - Check market sell availability
 *   - List closed orders
 *
 * NOTE: SG has only SGD + USDT markets. SGD-BTC is used as the default market.
 *       Trade data is very sparse — orderbook may have low liquidity.
 *
 * Dry run (default):
 *     Queries order info only. No orders placed.
 *     Safe to run immediately for testing.
 *
 * Live execution (DRY_RUN=false):
 *     Places a limit buy order -> queries -> cancels it.
 *
 * Usage:
 *     # Dry run (default) — queries only, no orders
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/orders.ts
 *
 *     # Live execution — limit buy -> cancel
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/orders.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const MARKET = 'SGD-BTC';

// Set DRY_RUN=false to enable real order execution
const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';

const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

// ---------------------------------------------------------------------------
// Price rounding helper
// ---------------------------------------------------------------------------

function _roundPrice(price: number, tickSize: number): string {
  const rounded = Math.floor(price / tickSize) * tickSize;
  if (tickSize >= 1) {
    return rounded.toFixed(0);
  }
  const decimals = tickSize.toString().split('.')[1]?.length ?? 0;
  return rounded.toFixed(decimals);
}

// ---------------------------------------------------------------------------
// 1. Check Order Conditions
// ---------------------------------------------------------------------------

async function checkOrderChance(client: Upbit): Promise<void> {
  _divider('1. Order Conditions');

  const chance = await client.orders.retrieveChance({ market: MARKET });

  console.log(`  Market:         ${MARKET}`);
  console.log(`  Bid Fee:        ${chance.bid_fee}`);
  console.log(`  Ask Fee:        ${chance.ask_fee}`);
  console.log(`  Bid Types:      ${chance.market.bid_types}`);
  console.log(`  Ask Types:      ${chance.market.ask_types}`);
  console.log(`  Min Bid Total:  ${chance.market.bid.min_total}`);
  console.log(`  Min Ask Total:  ${chance.market.ask.min_total}`);
}

// ---------------------------------------------------------------------------
// 2. Limit Buy -> Query -> Cancel
// ---------------------------------------------------------------------------

async function limitBidAndCancel(client: Upbit): Promise<void> {
  _divider('2. Limit Buy -> Query -> Cancel');

  // Query tick_size from orderbook/instruments API
  // WARNING: This example queries tick_size via API on every order.
  // Querying tick_size on every order is NOT recommended in production.
  // Refer to the official Upbit documentation for exact tick size policies.
  const instruments = await client.orderbooks.listInstruments({ markets: MARKET });
  const tickSize = parseFloat(instruments[0]!.tick_size);
  console.log(`  Tick Size:     ${tickSize}`);

  // Get best bid price
  const orderbooks = await client.orderbooks.list({ markets: MARKET });
  const bestBid = parseFloat(orderbooks[0]!.orderbook_units[0]!.bid_price);
  console.log(
    `  Best Bid:      ${bestBid.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} SGD`,
  );

  // Place order at 3% below best bid to avoid execution
  const targetPrice = _roundPrice(bestBid * 0.97, tickSize);
  const volume = '0.0001';
  console.log(
    `  Order Price:   ${parseFloat(targetPrice).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} SGD (3% discount)`,
  );
  console.log(`  Order Volume:  ${volume}`);

  if (DRY_RUN) {
    console.log('\n  [SKIPPED] Dry run mode — no order placed.');
    return;
  }

  // Create order
  const order = await client.orders.create({
    market: MARKET,
    side: 'bid',
    ord_type: 'limit',
    price: targetPrice,
    volume,
  });
  console.log('\n  Order Created');
  console.log(`  UUID:   ${order.uuid}`);
  console.log(`  State:  ${order.state}`);

  // Query order
  const info = await client.orders.retrieve({ uuid: order.uuid });
  console.log(`  Query:  state=${info.state}, executed=${info.executed_volume}`);

  // Cancel order
  await client.orders.cancel({ uuid: order.uuid });
  let cancelled = order;
  for (let i = 0; i < 10; i++) {
    cancelled = await client.orders.retrieve({ uuid: order.uuid });
    if (cancelled.state === 'done' || cancelled.state === 'cancel') {
      break;
    }
    await sleep(0.5);
  }
  console.log(`  Cancel: state=${cancelled.state}`);
}

// ---------------------------------------------------------------------------
// 3. Check Market Sell Availability
// ---------------------------------------------------------------------------

async function checkMarketSell(client: Upbit): Promise<void> {
  _divider('3. Balance & Market Sell Availability');

  const coin = MARKET.split('-')[1]!;

  const accounts = await client.accounts.list();
  const target = accounts.find((a) => a.currency === coin);

  if (!target || parseFloat(target.balance) === 0) {
    console.log(`  No ${coin} balance found.`);
  } else {
    const balance = parseFloat(target.balance);
    const avgBuy = parseFloat(target.avg_buy_price);
    console.log(`  Asset:     ${coin}`);
    console.log(`  Balance:   ${balance.toFixed(8)}`);
    console.log(
      `  Avg Price: ${avgBuy.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} SGD`,
    );
  }

  const chance = await client.orders.retrieveChance({ market: MARKET });
  if (chance.market.ask_types.includes('market')) {
    console.log('  Market Sell: Available');
  } else {
    console.log(`  Market Sell: Not available (ask_types=${chance.market.ask_types})`);
  }
}

// ---------------------------------------------------------------------------
// 4. Closed Orders
// ---------------------------------------------------------------------------

async function listClosedOrders(client: Upbit): Promise<void> {
  _divider('4. Closed Orders');

  const closed = await client.orders.listClosed({ market: MARKET, limit: 5 });
  if (!closed.length) {
    console.log('  No closed orders found.');
    return;
  }

  console.log(
    `  ${'UUID'.padStart(10)} ${'Side'.padStart(4)} ${'Type'.padStart(8)} ${'State'.padStart(
      6,
    )} ${'Executed'.padStart(14)}`,
  );
  console.log(`  ${'-'.repeat(50)}`);
  for (const o of closed) {
    const side = o.side === 'bid' ? 'BUY' : 'SELL';
    console.log(
      `  ${(o.uuid.slice(0, 8) + '...').padStart(10)}` +
        ` ${side.padStart(4)}` +
        ` ${o.ord_type.padStart(8)}` +
        ` ${o.state.padStart(6)}` +
        ` ${o.executed_volume.padStart(14)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit({ environment: 'sg' });

  await checkOrderChance(client);
  await limitBidAndCancel(client);
  await checkMarketSell(client);
  await listClosedOrders(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  Orders scenario completed (SG)');
  console.log('='.repeat(60));
  console.log('\n  * This example is for educational purposes only.');
  console.log('    Use at your own risk for actual trading.');
}

main().catch(console.error);
