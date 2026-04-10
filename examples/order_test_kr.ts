/**
 * 주문 생성 테스트 시나리오.
 *
 * 주문 생성 테스트 API를 사용하여 실제 주문 없이 다양한 주문 유형을 검증하는 예제입니다.
 *   - 주문 가능 정보 확인
 *   - 지정가 매수/매도 테스트
 *   - 시장가 매수/매도 테스트
 *   - 최유리 매수/매도 테스트 (IOC)
 *   - 잘못된 주문 요청 검증
 *
 * 주문 생성 테스트 API는 실제 주문과 동일한 검증 과정을 거치지만,
 * 주문이 실제로 생성되지 않으므로 수수료 없이 안전하게 테스트할 수 있습니다.
 * 응답으로 반환된 UUID는 주문 조회나 취소에 사용할 수 없습니다.
 *
 * 실행:
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/order_test_kr.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// 설정값
// ---------------------------------------------------------------------------

const MARKET = 'KRW-BTC';
const TEST_VOLUME = '0.0001';

const fmtKrw = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 0 });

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
// 1. 주문 가능 정보 확인
// ---------------------------------------------------------------------------

async function checkOrderChance(client: Upbit): Promise<void> {
  _divider('1. 주문 가능 정보 확인');
  const chance = await client.orders.retrieveChance({ market: MARKET });
  console.log(`  마켓:          ${MARKET}`);
  console.log(`  매수 수수료:   ${chance.bid_fee}`);
  console.log(`  매도 수수료:   ${chance.ask_fee}`);
  console.log(`  매수 주문유형: ${chance.market.bid_types}`);
  console.log(`  매도 주문유형: ${chance.market.ask_types}`);
  console.log(`  최소 매수금액: ${chance.market.bid.min_total}`);
  console.log(`  최소 매도금액: ${chance.market.ask.min_total}`);
}

// ---------------------------------------------------------------------------
// 2. 지정가 매수/매도 테스트
// ---------------------------------------------------------------------------

async function testLimitOrders(client: Upbit): Promise<void> {
  _divider('2. 지정가 매수/매도 테스트');

  // 호가 단위(tick_size) 조회
  // WARNING: 이 예제는 주문 시마다 호가 단위를 API로 조회합니다.
  // 실 서비스에서는 매 주문마다 호가 단위를 조회하는 것은 권장하지 않습니다.
  // 정확한 호가 단위 정책은 업비트 공식 문서를 참고하세요.
  const instruments = await client.orderbooks.listInstruments({ markets: MARKET });
  const tickSize = parseFloat(instruments[0]!.tick_size);
  console.log(`  호가 단위:     ${tickSize}`);

  const orderbooks = await client.orderbooks.list({ markets: MARKET });
  const bestBid = parseFloat(orderbooks[0]!.orderbook_units[0]!.bid_price);
  console.log(`  최고 매수호가: ${fmtKrw(bestBid)} KRW`);

  // --- 지정가 매수 (3% 할인) ---
  const bidPrice = _roundPrice(bestBid * 0.97, tickSize);
  console.log(`\n  [지정가 매수]`);
  console.log(`  주문 가격:     ${fmtKrw(parseInt(bidPrice))} KRW (3% 할인)`);
  console.log(`  주문 수량:     ${TEST_VOLUME}`);

  const bidOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'bid',
    ord_type: 'limit',
    price: bidPrice,
    volume: TEST_VOLUME,
  });
  console.log(`  → UUID:  ${bidOrder.uuid}`);
  console.log(`  → 상태:  ${bidOrder.state}`);
  console.log(`  → 유형:  ${bidOrder.ord_type}`);

  // --- 지정가 매도 (3% 할증) ---
  const askPrice = _roundPrice(bestBid * 1.03, tickSize);
  console.log(`\n  [지정가 매도]`);
  console.log(`  주문 가격:     ${fmtKrw(parseInt(askPrice))} KRW (3% 할증)`);
  console.log(`  주문 수량:     ${TEST_VOLUME}`);

  const askOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'ask',
    ord_type: 'limit',
    price: askPrice,
    volume: TEST_VOLUME,
  });
  console.log(`  → UUID:  ${askOrder.uuid}`);
  console.log(`  → 상태:  ${askOrder.state}`);
  console.log(`  → 유형:  ${askOrder.ord_type}`);
}

// ---------------------------------------------------------------------------
// 3. 시장가 매수/매도 테스트
// ---------------------------------------------------------------------------

async function testMarketOrders(client: Upbit): Promise<void> {
  _divider('3. 시장가 매수/매도 테스트');

  const chance = await client.orders.retrieveChance({ market: MARKET });
  const minTotal = chance.market.bid.min_total;

  // --- 시장가 매수 (총액 지정) ---
  console.log(`  [시장가 매수]`);
  console.log(`  주문 금액:     ${fmtKrw(parseFloat(minTotal))} KRW (최소 주문금액)`);

  const buyOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'bid',
    ord_type: 'price',
    price: minTotal,
  });
  console.log(`  → UUID:  ${buyOrder.uuid}`);
  console.log(`  → 상태:  ${buyOrder.state}`);
  console.log(`  → 유형:  ${buyOrder.ord_type}`);

  // --- 시장가 매도 (수량 지정) ---
  console.log(`\n  [시장가 매도]`);
  console.log(`  주문 수량:     ${TEST_VOLUME}`);

  const sellOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'ask',
    ord_type: 'market',
    volume: TEST_VOLUME,
  });
  console.log(`  → UUID:  ${sellOrder.uuid}`);
  console.log(`  → 상태:  ${sellOrder.state}`);
  console.log(`  → 유형:  ${sellOrder.ord_type}`);
}

// ---------------------------------------------------------------------------
// 4. 최유리 매수/매도 테스트 (IOC)
// ---------------------------------------------------------------------------

async function testBestOrders(client: Upbit): Promise<void> {
  _divider('4. 최유리 매수/매도 테스트 (IOC)');

  const chance = await client.orders.retrieveChance({ market: MARKET });
  const minTotal = chance.market.bid.min_total;

  // --- 최유리 매수 (총액 지정, IOC) ---
  console.log(`  [최유리 매수 — IOC]`);
  console.log(`  주문 금액:     ${fmtKrw(parseFloat(minTotal))} KRW (최소 주문금액)`);

  const bidOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'bid',
    ord_type: 'best',
    price: minTotal,
    time_in_force: 'ioc',
  });
  console.log(`  → UUID:  ${bidOrder.uuid}`);
  console.log(`  → 상태:  ${bidOrder.state}`);
  console.log(`  → 유형:  ${bidOrder.ord_type}`);

  // --- 최유리 매도 (수량 지정, IOC) ---
  console.log(`\n  [최유리 매도 — IOC]`);
  console.log(`  주문 수량:     ${TEST_VOLUME}`);

  const askOrder = await client.orders.testCreate({
    market: MARKET,
    side: 'ask',
    ord_type: 'best',
    volume: TEST_VOLUME,
    time_in_force: 'ioc',
  });
  console.log(`  → UUID:  ${askOrder.uuid}`);
  console.log(`  → 상태:  ${askOrder.state}`);
  console.log(`  → 유형:  ${askOrder.ord_type}`);
}

// ---------------------------------------------------------------------------
// 5. 잘못된 주문 요청 검증
// ---------------------------------------------------------------------------

async function testValidation(client: Upbit): Promise<void> {
  _divider('5. 잘못된 주문 요청 검증');

  // --- 존재하지 않는 마켓 ---
  console.log(`  [검증] 존재하지 않는 마켓 (KRW-INVALID)`);
  try {
    await client.orders.testCreate({
      market: 'KRW-INVALID',
      side: 'bid',
      ord_type: 'limit',
      price: '10000',
      volume: '1',
    });
    console.log('  → 예상과 다르게 성공했습니다.');
  } catch (e) {
    console.log(`  → 에러 발생 (정상): ${e}`);
  }

  // --- 지정가 주문에 가격 누락 ---
  console.log(`\n  [검증] 지정가 주문 가격 누락`);
  try {
    await client.orders.testCreate({
      market: MARKET,
      side: 'bid',
      ord_type: 'limit',
      volume: TEST_VOLUME,
    });
    console.log('  → 예상과 다르게 성공했습니다.');
  } catch (e) {
    console.log(`  → 에러 발생 (정상): ${e}`);
  }
}

// ---------------------------------------------------------------------------
// 실행
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit();

  await checkOrderChance(client);
  await testLimitOrders(client);
  await testMarketOrders(client);
  await testBestOrders(client);
  await testValidation(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  주문 테스트 시나리오 완료');
  console.log('='.repeat(60));
  console.log('\n  ※ 주문 생성 테스트 API는 실제 주문을 생성하지 않습니다.');
  console.log('    반환된 UUID는 주문 조회/취소에 사용할 수 없습니다.');
}

main().catch(console.error);
