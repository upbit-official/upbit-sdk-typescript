/**
 * 지표 산출 시나리오.
 *
 * 업비트 Quotation API 응답을 활용하여 투자 지표를 산출하는 예제입니다.
 *   - 24시간 누적 거래대금 상위 5개 페어
 *   - RSI(상대강도지수) 산출
 *
 * Quotation API는 인증이 필요하지 않습니다.
 *
 * 실행:
 *     npx tsx examples/indicators_kr.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

const fmtKrw = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 0 });

// ---------------------------------------------------------------------------
// 1. 24시간 누적 거래대금 상위 5개 페어
// ---------------------------------------------------------------------------

async function top5ByTradeVolume(client: Upbit): Promise<void> {
  _divider('1. 24시간 누적 거래대금 상위 5개 (KRW 마켓)');

  const tickers = await client.tickers.listByQuoteCurrencies({ quote_currencies: 'KRW' });
  const top5 = [...tickers]
    .sort((a, b) => parseFloat(b.acc_trade_price_24h) - parseFloat(a.acc_trade_price_24h))
    .slice(0, 5);

  function fmtKor(value: number): string {
    if (value >= 1_0000_0000_0000) return `약 ${(value / 1_0000_0000_0000).toFixed(1)}조`;
    if (value >= 1_0000_0000) return `약 ${Math.floor(value / 1_0000_0000).toLocaleString()}억`;
    return fmtKrw(value);
  }

  console.log(`  ${'마켓'.padEnd(12)} ${'현재가'.padStart(14)} ${'24h 거래대금'.padStart(18)}  단위`);
  console.log(`  ${'-'.repeat(60)}`);
  for (const t of top5) {
    const price = parseFloat(t.trade_price);
    const acc = parseFloat(t.acc_trade_price_24h);
    console.log(
      `  ${t.market.padEnd(12)}` +
        ` ${fmtKrw(price).padStart(14)}` +
        ` ${fmtKrw(acc).padStart(18)}` +
        `  (${fmtKor(acc)})`,
    );
  }
}

// ---------------------------------------------------------------------------
// 2. RSI(상대강도지수) 산출
// ---------------------------------------------------------------------------

async function calculateRsi(client: Upbit, market = 'KRW-BTC', period = 14): Promise<void> {
  _divider(`2. RSI 지표 산출 (${market}, ${period}일)`);

  const candlesRaw = await client.candles.listDays({ market, count: 200 });
  const candles = [...candlesRaw].reverse();

  if (candles.length < period) {
    console.log(`  오류: 최소 ${period}개의 캔들이 필요합니다 (현재 ${candles.length}개)`);
    return;
  }

  const gains: number[] = [];
  const losses: number[] = [];
  for (const c of candles) {
    const change = parseFloat(c.change_price);
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }

  let au = gains.slice(0, period).reduce((s, v) => s + v, 0) / period;
  let ad = losses.slice(0, period).reduce((s, v) => s + v, 0) / period;

  for (let i = period; i < gains.length; i++) {
    au = (au * (period - 1) + gains[i]!) / period;
    ad = (ad * (period - 1) + losses[i]!) / period;
  }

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

  console.log(
    `  데이터 기간: ${(candles[0]!.candle_date_time_kst ?? 'N/A').slice(0, 10)} ~ ${(
      candles[candles.length - 1]!.candle_date_time_kst ?? 'N/A'
    ).slice(0, 10)}`,
  );
  console.log(`  사용 캔들 수: ${candles.length}개`);
  console.log();
  console.log(`  AU (평균 상승폭): ${au.toFixed(4)}`);
  console.log(`  AD (평균 하락폭): ${ad.toFixed(4)}`);
  console.log(`  RS (상대강도):    ${rsStr}`);
  console.log(`  RSI:              ${rsiVal.toFixed(4)}`);
  console.log();

  if (rsiVal >= 70) console.log('  해석: 과매수 구간 (RSI >= 70)');
  else if (rsiVal <= 30) console.log('  해석: 과매도 구간 (RSI <= 30)');
  else console.log('  해석: 중립 구간 (30 < RSI < 70)');

  console.log();
  console.log('  * RSI는 보조 지표이며 매매 판단의 절대 근거로 사용할 수 없습니다.');
}

async function main(): Promise<void> {
  const client = new Upbit();
  await top5ByTradeVolume(client);
  await calculateRsi(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  지표 산출 시나리오 완료');
  console.log('='.repeat(60));
  console.log('\n  ※ 이 예제는 교육 목적으로 작성되었습니다.');
  console.log('    실제 투자에 사용할 경우 발생하는 손실에 대해 책임지지 않습니다.');
}

main().catch(console.error);
