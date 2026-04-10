/**
 * 주문 생성 및 관리 시나리오.
 *
 * 업비트 Exchange API를 사용하여 주문을 생성하고 관리하는 예제입니다.
 *   - 주문 가능 정보 확인
 *   - 지정가 매수 주문 생성 → 조회 → 취소
 *   - 시장가 매도 가능 여부 확인
 *   - 완료 주문 목록 조회
 *
 * Dry run (기본):
 *     주문 관련 정보 조회만 수행하며, 실제 주문을 생성하지 않습니다.
 *
 * 실제 실행 (DRY_RUN=false):
 *     지정가 매수 주문 생성 → 조회 → 취소를 실행합니다.
 *
 * 실행:
 *     # Dry run (기본) — 조회만, 주문 없음
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples_kr/orders.ts
 *
 *     # 실제 실행 — 지정가 매수 → 취소
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples_kr/orders.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

const MARKET = 'KRW-BTC';
const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';
const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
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
// 2. 지정가 매수 → 조회 → 취소
// ---------------------------------------------------------------------------

async function limitBidAndCancel(client: Upbit): Promise<void> {
  _divider('2. 지정가 매수 → 조회 → 취소');

  const instruments = await client.orderbooks.listInstruments({ markets: MARKET });
  const tickSize = parseFloat(instruments[0]!.tick_size);
  console.log(`  호가 단위:     ${tickSize}`);

  const orderbooks = await client.orderbooks.list({ markets: MARKET });
  const bestBid = parseFloat(orderbooks[0]!.orderbook_units[0]!.bid_price);
  console.log(`  최고 매수호가: ${fmtKrw(bestBid)} KRW`);

  const targetPrice = _roundPrice(bestBid * 0.97, tickSize);
  const volume = '0.0001';
  console.log(`  주문 가격:     ${fmtKrw(parseInt(targetPrice))} KRW (3% 할인)`);
  console.log(`  주문 수량:     ${volume}`);

  if (DRY_RUN) {
    console.log('\n  [건너뜀] Dry run 모드이므로 실제 주문을 생략합니다.');
    return;
  }

  const order = await client.orders.create({
    market: MARKET,
    side: 'bid',
    ord_type: 'limit',
    price: targetPrice,
    volume,
  });
  console.log('\n  주문 생성 완료');
  console.log(`  UUID:   ${order.uuid}`);
  console.log(`  상태:   ${order.state}`);

  const info = await client.orders.retrieve({ uuid: order.uuid });
  console.log(`  조회:   상태=${info.state}, 체결수량=${info.executed_volume}`);

  await client.orders.cancel({ uuid: order.uuid });
  let cancelled = order;
  for (let i = 0; i < 10; i++) {
    cancelled = await client.orders.retrieve({ uuid: order.uuid });
    if (cancelled.state === 'done' || cancelled.state === 'cancel') break;
    await sleep(0.5);
  }
  console.log(`  취소:   상태=${cancelled.state}`);
}

// ---------------------------------------------------------------------------
// 3. 보유 자산 확인 + 시장가 매도 가능 여부
// ---------------------------------------------------------------------------

async function checkMarketSell(client: Upbit): Promise<void> {
  _divider('3. 보유 자산 확인 + 시장가 매도 가능 여부');
  const coin = MARKET.split('-')[1]!;
  const accounts = await client.accounts.list();
  const target = accounts.find((a) => a.currency === coin);

  if (!target || parseFloat(target.balance) === 0) {
    console.log(`  ${coin} 보유량이 없습니다.`);
  } else {
    console.log(`  보유 자산:   ${coin}`);
    console.log(`  보유 수량:   ${parseFloat(target.balance).toFixed(8)}`);
    console.log(`  평균 매수가: ${fmtKrw(parseFloat(target.avg_buy_price))} KRW`);
  }

  const chance = await client.orders.retrieveChance({ market: MARKET });
  if (chance.market.ask_types.includes('market')) {
    console.log('  시장가 매도: 가능');
  } else {
    console.log(`  시장가 매도: 불가능 (ask_types=${chance.market.ask_types})`);
  }
}

// ---------------------------------------------------------------------------
// 4. 완료 주문 목록 조회
// ---------------------------------------------------------------------------

async function listClosedOrders(client: Upbit): Promise<void> {
  _divider('4. 완료 주문 목록 조회');
  const closed = await client.orders.listClosed({ market: MARKET, limit: 5 });
  if (!closed.length) {
    console.log('  완료 주문이 없습니다.');
    return;
  }

  console.log(
    `  ${'UUID'.padStart(10)} ${'구분'.padStart(4)} ${'유형'.padStart(8)} ${'상태'.padStart(
      6,
    )} ${'체결수량'.padStart(14)}`,
  );
  console.log(`  ${'-'.repeat(50)}`);
  for (const o of closed) {
    const side = o.side === 'bid' ? '매수' : '매도';
    console.log(
      `  ${(o.uuid.slice(0, 8) + '...').padStart(10)} ${side.padStart(4)} ${o.ord_type.padStart(
        8,
      )} ${o.state.padStart(6)} ${o.executed_volume.padStart(14)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 실행
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit();
  await checkOrderChance(client);
  await limitBidAndCancel(client);
  await checkMarketSell(client);
  await listClosedOrders(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  주문 시나리오 완료');
  console.log('='.repeat(60));
  console.log('\n  ※ 이 예제는 교육 목적으로 작성되었습니다.');
  console.log('    실제 투자에 사용할 경우 발생하는 손실에 대해 책임지지 않습니다.');
}

main().catch(console.error);
