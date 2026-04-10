/**
 * DCA (정기 매수) 자동 시장가 매수 시나리오.
 *
 * 업비트 Exchange API를 사용하여 일정 금액을 주기적으로 시장가 매수하는 예제입니다.
 *   - 현재가 조회 및 매수 설정 확인
 *   - 지정 횟수만큼 시장가 매수 반복
 *   - 매수 결과 요약 (총 매수금액, 총 매수수량, 평균 단가)
 *
 * Dry run (기본): 현재가 조회만. 실제 실행 (DRY_RUN=false): 실제 시장가 매수.
 *
 * 실행:
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples_kr/dca.ts
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples_kr/dca.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

const MARKET = 'KRW-BTC';
const BUY_AMOUNT = '5000';
const TOTAL_ROUNDS = 3;
const INTERVAL = 5;
const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';
const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
const fmtKrw = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 0 });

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

async function setup(client: Upbit): Promise<void> {
  const modeLabel = DRY_RUN ? 'DRY RUN' : '실제 실행';
  _divider(`1. DCA 설정 [${modeLabel}]`);
  const current = await _currentPrice(client);
  const totalNeeded = parseFloat(BUY_AMOUNT) * TOTAL_ROUNDS;

  if (DRY_RUN) {
    console.log(`  현재가:       ${fmtKrw(current).padStart(14)} KRW`);
  } else {
    const fiat = MARKET.split('-')[0]!;
    let accounts;
    try {
      accounts = await client.accounts.list();
    } catch (e) {
      console.error(`  [오류] 계좌 조회 실패 (API 키를 확인하세요): ${e}`);
      process.exit(1);
    }
    const fiatAccount = accounts.find((a) => a.currency === fiat);
    const available = fiatAccount ? parseFloat(fiatAccount.balance) : 0;
    if (available < totalNeeded) {
      console.error(
        `  [오류] ${fiat} 잔고(${fmtKrw(available)})가 총 필요 금액(${fmtKrw(totalNeeded)})보다 적습니다.`,
      );
      process.exit(1);
    }
    console.log(`  현재가:       ${fmtKrw(current).padStart(14)} KRW`);
    console.log(`  ${fiat} 잔고:  ${fmtKrw(available).padStart(14)} KRW`);
  }
  console.log(`  마켓:         ${MARKET}`);
  console.log(`  1회 매수금액: ${fmtKrw(parseFloat(BUY_AMOUNT)).padStart(14)} KRW`);
  console.log(`  매수 횟수:    ${TOTAL_ROUNDS}회`);
  console.log(`  매수 간격:    ${INTERVAL}초`);
  console.log(`  총 필요금액:  ${fmtKrw(totalNeeded).padStart(14)} KRW`);
  if (DRY_RUN) console.log('\n  ※ Dry run 모드: 주문이 실행되지 않습니다.');
}

async function executeDca(client: Upbit): Promise<BuyResult[]> {
  _divider('2. DCA 매수 실행');
  if (DRY_RUN) {
    console.log('  [건너뜀] Dry run 모드이므로 실제 주문을 생략합니다.\n');
    for (let r = 1; r <= TOTAL_ROUNDS; r++) {
      const current = await _currentPrice(client);
      const estVolume = parseFloat(BUY_AMOUNT) / current;
      console.log(
        `  [${r}/${TOTAL_ROUNDS}] 현재가: ${fmtKrw(current).padStart(
          14,
        )} KRW  (예상 수량: ${estVolume.toFixed(8)})`,
      );
      if (r < TOTAL_ROUNDS) await sleep(INTERVAL);
    }
    return [];
  }

  const results: BuyResult[] = [];
  for (let r = 1; r <= TOTAL_ROUNDS; r++) {
    console.log(`\n  [${r}/${TOTAL_ROUNDS}] 시장가 매수 (${BUY_AMOUNT} KRW) ...`);
    let result: BuyResult;
    try {
      result = await _executeSingleBuy(client, r);
    } catch (e) {
      console.log(`  [오류] 주문 처리 중 에러: ${e}`);
      result = { round: r, spent: 0, volume: 0, success: false };
    }
    results.push(result);
    if (r < TOTAL_ROUNDS) {
      if (result.success) console.log(`  ${INTERVAL}초 후 다음 매수...`);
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
  console.log(`  상태:   ${order.state}`);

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
    console.log(`  [경고] 체결 대기 시간 초과 (상태: ${info.state})`);
    return { round: r, spent: 0, volume: 0, success: false };
  }

  if (info.state === 'done' && info.trades) {
    let spent = 0,
      volume = 0;
    for (const t of info.trades) {
      if (t.funds) spent += parseFloat(t.funds);
      if (t.volume) volume += parseFloat(t.volume);
    }
    const avgPrice = volume > 0 ? spent / volume : 0;
    console.log(`  체결 금액: ${fmtKrw(spent).padStart(14)} KRW`);
    console.log(`  체결 수량: ${volume.toFixed(8)}`);
    console.log(`  체결 단가: ${fmtKrw(avgPrice).padStart(14)} KRW`);
    return { round: r, spent, volume, success: true };
  }
  console.log(`  체결 상태: ${info.state}`);
  return { round: r, spent: 0, volume: 0, success: false };
}

function showSummary(results: BuyResult[]): void {
  _divider('3. 매수 결과 요약');
  if (!results.length) {
    console.log('  결과 없음 (Dry run 모드)');
    return;
  }
  const successes = results.filter((r) => r.success);
  const failures = results.filter((r) => !r.success);
  if (successes.length) {
    const totalSpent = successes.reduce((s, r) => s + r.spent, 0);
    const totalVolume = successes.reduce((s, r) => s + r.volume, 0);
    const avgPrice = totalVolume > 0 ? totalSpent / totalVolume : 0;
    console.log(`  성공 횟수:     ${successes.length}/${results.length}`);
    console.log(`  총 매수금액:   ${fmtKrw(totalSpent).padStart(14)} KRW`);
    console.log(`  총 매수수량:   ${totalVolume.toFixed(8)}`);
    console.log(`  평균 매수단가: ${fmtKrw(avgPrice).padStart(14)} KRW`);
  } else {
    console.log('  성공한 매수가 없습니다.');
  }
  if (failures.length) console.log(`  실패 횟수:     ${failures.length}`);
}

async function main(): Promise<void> {
  const client = new Upbit();
  await setup(client);
  const results = await executeDca(client);
  showSummary(results);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  DCA 시나리오 완료');
  console.log('='.repeat(60));
  console.log('\n  ※ 이 예제는 교육 목적으로 작성되었습니다.');
  console.log('    실제 투자에 사용할 경우 발생하는 손실에 대해 책임지지 않습니다.');
}

main().catch(console.error);
