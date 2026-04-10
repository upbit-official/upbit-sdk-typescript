/**
 * Order Creation Test Scenario (SG — Singapore).
 *
 * Validates various order types without placing real orders using the Upbit Exchange API
 * on the Singapore (SG) environment.
 *   - Check order conditions
 *   - Test limit buy/sell orders
 *   - Test market buy/sell orders
 *   - Test best buy/sell orders (IOC)
 *   - Validate error handling for invalid requests
 *
 * The Order Creation Test API performs the same validation as a real order but
 * does not actually create the order. No fees are charged.
 * The UUID returned in the response cannot be used for order queries or cancellations.
 *
 * NOTE: SG has only SGD + USDT markets. SGD-BTC is used as the default market.
 *       Trade data is very sparse — orderbook may have low liquidity.
 *
 * Usage:
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/order_test.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const MARKET = 'SGD-BTC';
const TEST_VOLUME = '0.0001';

const fmtSgd = (v: number) =>
  v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

function _roundPrice(price: number, tickSize: number): string {
  const rounded = Math.floor(price / tickSize) * tickSize;
  if (tickSize >= 1) return rounded.toFixed(0);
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
// 2. Limit Buy/Sell Test
// ---------------------------------------------------------------------------

async function testLimitOrders(client: Upbit): Promise<void> {
  _divider('2. Limit Buy/Sell Test');

  // Query tick_size from orderbook/instruments API
  // WARNING: This example queries tick_size via API on every order.
  // Querying tick_size on every order is NOT recommended in production.
  // Refer to the official Upbit documentation for exact tick size policies.
  const instruments = await client.orderbooks.listInstruments({ markets: MARKET });
  const tickSize = parseFloat(instruments[0]!.tick_size);
  console.log(`  Tick Size:     ${tickSize}`);

  const orderbooks = await client.orderbooks.list({ markets: MARKET });
  const bestBid = parseFloat(orderbooks[0]!.orderbook_units[0]!.bid_price);
  console.log(`  Best Bid:      ${fmtSgd(bestBid)} SGD`);

  // --- Limit Buy (3% discount) ---
  const bidPrice = _roundPrice(bestBid * 0.97, tickSize);
  console.log(`\n  [Limit Buy]`);
  console.log(`  Order Price:   ${fmtSgd(parseFloat(bidPrice))} SGD (3% discount)`);
  console.log(`  Order Volume:  ${TEST_VOLUME}`);

  const bidOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'bid',
    ord_type: 'limit',
    price: bidPrice,
    volume: TEST_VOLUME,
  });
  console.log(`  -> UUID:  ${bidOrder.uuid}`);
  console.log(`  -> State: ${bidOrder.state}`);
  console.log(`  -> Type:  ${bidOrder.ord_type}`);

  // --- Limit Sell (3% premium) ---
  const askPrice = _roundPrice(bestBid * 1.03, tickSize);
  console.log(`\n  [Limit Sell]`);
  console.log(`  Order Price:   ${fmtSgd(parseFloat(askPrice))} SGD (3% premium)`);
  console.log(`  Order Volume:  ${TEST_VOLUME}`);

  const askOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'ask',
    ord_type: 'limit',
    price: askPrice,
    volume: TEST_VOLUME,
  });
  console.log(`  -> UUID:  ${askOrder.uuid}`);
  console.log(`  -> State: ${askOrder.state}`);
  console.log(`  -> Type:  ${askOrder.ord_type}`);
}

// ---------------------------------------------------------------------------
// 3. Market Buy/Sell Test
// ---------------------------------------------------------------------------

async function testMarketOrders(client: Upbit): Promise<void> {
  _divider('3. Market Buy/Sell Test');

  const chance = await client.orders.retrieveChance({ market: MARKET });
  const minTotal = chance.market.bid.min_total;

  // --- Market Buy (total amount) ---
  console.log(`  [Market Buy]`);
  console.log(`  Order Amount:  ${fmtSgd(parseFloat(minTotal))} SGD (minimum total)`);

  const buyOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'bid',
    ord_type: 'price',
    price: minTotal,
  });
  console.log(`  -> UUID:  ${buyOrder.uuid}`);
  console.log(`  -> State: ${buyOrder.state}`);
  console.log(`  -> Type:  ${buyOrder.ord_type}`);

  // --- Market Sell (volume) ---
  console.log(`\n  [Market Sell]`);
  console.log(`  Order Volume:  ${TEST_VOLUME}`);

  const sellOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'ask',
    ord_type: 'market',
    volume: TEST_VOLUME,
  });
  console.log(`  -> UUID:  ${sellOrder.uuid}`);
  console.log(`  -> State: ${sellOrder.state}`);
  console.log(`  -> Type:  ${sellOrder.ord_type}`);
}

// ---------------------------------------------------------------------------
// 4. Best Buy/Sell Test (IOC)
// ---------------------------------------------------------------------------

async function testBestOrders(client: Upbit): Promise<void> {
  _divider('4. Best Buy/Sell Test (IOC)');

  const chance = await client.orders.retrieveChance({ market: MARKET });
  const minTotal = chance.market.bid.min_total;

  // --- Best Buy (total amount, IOC) ---
  console.log(`  [Best Buy — IOC]`);
  console.log(`  Order Amount:  ${fmtSgd(parseFloat(minTotal))} SGD (minimum total)`);

  const bidOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'bid',
    ord_type: 'best',
    price: minTotal,
    time_in_force: 'ioc',
  });
  console.log(`  -> UUID:  ${bidOrder.uuid}`);
  console.log(`  -> State: ${bidOrder.state}`);
  console.log(`  -> Type:  ${bidOrder.ord_type}`);

  // --- Best Sell (volume, IOC) ---
  console.log(`\n  [Best Sell — IOC]`);
  console.log(`  Order Volume:  ${TEST_VOLUME}`);

  const askOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'ask',
    ord_type: 'best',
    volume: TEST_VOLUME,
    time_in_force: 'ioc',
  });
  console.log(`  -> UUID:  ${askOrder.uuid}`);
  console.log(`  -> State: ${askOrder.state}`);
  console.log(`  -> Type:  ${askOrder.ord_type}`);
}

// ---------------------------------------------------------------------------
// 5. Validate Error Handling
// ---------------------------------------------------------------------------

async function testValidation(client: Upbit): Promise<void> {
  _divider('5. Validate Error Handling');

  // --- Invalid market ---
  console.log(`  [Validate] Non-existent market (SGD-INVALID)`);
  try {
    await client.orders.testCreate({
      market: 'SGD-INVALID',
      side: 'bid',
      ord_type: 'limit',
      price: '10000',
      volume: '1',
    });
    console.log('  -> Unexpectedly succeeded.');
  } catch (e) {
    console.log(`  -> Error (expected): ${e}`);
  }

  // --- Missing price for limit order ---
  console.log(`\n  [Validate] Missing price for limit order`);
  try {
    await client.orders.testCreate({
      market: MARKET,
      side: 'bid',
      ord_type: 'limit',
      volume: TEST_VOLUME,
    });
    console.log('  -> Unexpectedly succeeded.');
  } catch (e) {
    console.log(`  -> Error (expected): ${e}`);
  }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit({ environment: 'sg' });

  await checkOrderChance(client);
  await testLimitOrders(client);
  await testMarketOrders(client);
  await testBestOrders(client);
  await testValidation(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  Order test scenario completed (SG)');
  console.log('='.repeat(60));
  console.log('\n  * The Order Creation Test API does not place real orders.');
  console.log('    The returned UUID cannot be used for queries or cancellations.');
}

main().catch(console.error);
