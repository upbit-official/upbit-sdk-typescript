/**
 * TP/SL (익절/손절) 자동 매도 시나리오.
 *
 * 업비트 Exchange API를 사용하여 현재가를 폴링하고,
 * 목표가(익절) 또는 손절가에 도달하면 시장가 매도를 실행하는 예제입니다.
 *
 * Dry run (기본): 현재가 기준, 주문 실행 안 함.
 * 실제 실행 (DRY_RUN=false): 평균 매수가 기준, 실제 매도 주문 실행.
 *
 * 실행:
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples_kr/tp_sl.ts
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples_kr/tp_sl.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

const MARKET = 'KRW-BTC';
const SELL_VOLUME = '0.0001';
const TP_PERCENT = 3;
const SL_PERCENT = 2;
const POLL_INTERVAL = 1;
const MAX_POLLS = 10;
const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';
const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
const fmtKrw = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 0 });

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

async function _currentPrice(client: Upbit): Promise<number> {
  const tickers = await client.tickers.listByTradingPairs({ markets: MARKET });
  return parseFloat(tickers[0]!.trade_price);
}

async function setup(client: Upbit): Promise<{ tpPrice: number; slPrice: number }> {
  const modeLabel = DRY_RUN ? 'DRY RUN' : '실제 실행';
  _divider(`1. TP/SL 설정 [${modeLabel}]`);
  const current = await _currentPrice(client);
  let basePrice: number;

  if (DRY_RUN) {
    basePrice = current;
    console.log(`  기준가:     ${fmtKrw(basePrice).padStart(14)} KRW (현재가)`);
  } else {
    const coin = MARKET.split('-')[1]!;
    let accounts;
    try {
      accounts = await client.accounts.list();
    } catch (e) {
      console.error(`  [오류] 계좌 조회 실패 (API 키를 확인하세요): ${e}`);
      process.exit(1);
    }
    const target = accounts.find((a) => a.currency === coin);
    if (!target || parseFloat(target.balance) === 0) {
      console.error(`  [오류] ${coin} 보유량이 없습니다.`);
      process.exit(1);
    }
    const balance = parseFloat(target.balance);
    if (balance < parseFloat(SELL_VOLUME)) {
      console.error(
        `  [오류] ${coin} 보유량(${balance.toFixed(8)})이 매도 수량(${SELL_VOLUME})보다 적습니다.`,
      );
      process.exit(1);
    }
    basePrice = parseFloat(target.avg_buy_price);
    console.log(`  잔고:       ${coin} ${balance.toFixed(8)}`);
    console.log(`  기준가:     ${fmtKrw(basePrice).padStart(14)} KRW (평균 매수가)`);
    console.log(`  현재가:     ${fmtKrw(current).padStart(14)} KRW`);
  }

  const tpPrice = basePrice * (1 + TP_PERCENT / 100);
  const slPrice = basePrice * (1 - SL_PERCENT / 100);
  console.log(`  마켓:       ${MARKET}`);
  console.log(`  매도 수량:  ${SELL_VOLUME}`);
  console.log(`  익절 가격:  ${fmtKrw(tpPrice).padStart(14)} KRW (+${TP_PERCENT}%)`);
  console.log(`  손절 가격:  ${fmtKrw(slPrice).padStart(14)} KRW (-${SL_PERCENT}%)`);
  console.log(`  폴링 간격:  ${POLL_INTERVAL}초 × 최대 ${MAX_POLLS}회`);
  if (DRY_RUN) console.log('\n  ※ Dry run 모드: 주문이 실행되지 않습니다.');
  return { tpPrice, slPrice };
}

async function monitorPrice(
  client: Upbit,
  tpPrice: number,
  slPrice: number,
): Promise<'tp' | 'sl' | 'timeout'> {
  _divider('2. 가격 모니터링 시작');
  for (let poll = 1; poll <= MAX_POLLS; poll++) {
    const current = await _currentPrice(client);
    process.stdout.write(
      `  [${String(poll).padStart(3)}/${MAX_POLLS}] 현재가: ${fmtKrw(current).padStart(14)} KRW`,
    );
    if (current >= tpPrice) {
      console.log('  → 익절 도달!');
      return 'tp';
    }
    if (current <= slPrice) {
      console.log('  → 손절 도달!');
      return 'sl';
    }
    console.log();
    if (poll < MAX_POLLS) await sleep(POLL_INTERVAL);
  }
  console.log(`\n  최대 폴링 횟수(${MAX_POLLS}회)에 도달했습니다.`);
  return 'timeout';
}

async function executeSell(client: Upbit, trigger: 'tp' | 'sl'): Promise<void> {
  _divider(`3. 매도 실행 (트리거: ${trigger === 'tp' ? '익절' : '손절'})`);
  if (DRY_RUN) {
    console.log('  [건너뜀] Dry run 모드이므로 실제 주문을 생략합니다.');
    return;
  }

  const order = await client.orders.create({
    market: MARKET,
    side: 'ask',
    ord_type: 'market',
    volume: SELL_VOLUME,
  });
  console.log('  주문 생성 완료');
  console.log(`  UUID:   ${order.uuid}`);
  console.log(`  상태:   ${order.state}`);

  let info = order;
  for (let i = 0; i < 20; i++) {
    info = await client.orders.retrieve({ uuid: order.uuid });
    if (info.state === 'done' || info.state === 'cancel') break;
    await sleep(0.5);
  }
  console.log(`  체결 상태: ${info.state}`);
  console.log(`  체결 수량: ${info.executed_volume}`);
  if (info.trades) {
    let total = 0;
    for (const t of info.trades) {
      if (t.funds) total += parseFloat(t.funds);
    }
    console.log(`  체결 금액: ${fmtKrw(total).padStart(14)} KRW`);
  }
}

async function main(): Promise<void> {
  const client = new Upbit();
  const { tpPrice, slPrice } = await setup(client);
  const trigger = await monitorPrice(client, tpPrice, slPrice);

  if (trigger === 'timeout') console.log('\n  시간 초과로 매도를 실행하지 않습니다.');
  else await executeSell(client, trigger);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  TP/SL 시나리오 완료');
  console.log('='.repeat(60));
  console.log('\n  ※ 이 예제는 교육 목적으로 작성되었습니다.');
  console.log('    실제 투자에 사용할 경우 발생하는 손실에 대해 책임지지 않습니다.');
}

main().catch(console.error);
