/**
 * 시세 조회 시나리오.
 *
 * 업비트 Quotation API를 사용하여 시세 정보를 조회하는 예제입니다.
 *   - 페어 목록 조회
 *   - 현재가(Ticker) 조회 (개별/복수/마켓 단위)
 *   - 캔들(OHLCV) 조회 (분/일/주/월봉, to 파라미터)
 *   - 최근 체결 내역 조회 (days_ago 포함)
 *   - 호가(Orderbook) 조회
 *   - WebSocket 실시간 시세 구독 (현재가/호가/캔들)
 *
 * Quotation API는 인증이 필요하지 않습니다.
 *
 * 실행:
 *     npx tsx examples/quotation_kr.ts
 */

import Upbit from '@upbit-official/upbit-sdk';
import type { ConnectPublicServerEvent } from '@upbit-official/upbit-sdk/resources/ws-public/ws-public';

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

const fmtKrw = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 0 });

// ---------------------------------------------------------------------------
// 1. 페어 목록 조회
// ---------------------------------------------------------------------------

async function listMarkets(client: Upbit): Promise<void> {
  _divider('1. 페어 목록 조회');

  const markets = await client.tradingPairs.list();
  console.log(`  전체 페어 수: ${markets.length}\n`);

  console.log(`  ${'마켓'.padEnd(12)} ${'한글명'.padEnd(12)} 영문명`);
  console.log(`  ${'-'.repeat(50)}`);
  for (const m of markets.slice(0, 5)) {
    console.log(`  ${m.market.padEnd(12)} ${(m.korean_name ?? '').padEnd(12)} ${m.english_name}`);
  }

  // 유의 종목 필터링 (market_warning == "CAUTION")
  const marketsDetail = await client.tradingPairs.list({ is_details: true });
  const warnings = marketsDetail.filter((m) => m.market_warning === 'CAUTION');
  console.log(`\n  유의 종목 수: ${warnings.length}`);
}

// ---------------------------------------------------------------------------
// 2. 현재가(Ticker) 조회
// ---------------------------------------------------------------------------

async function getTicker(client: Upbit): Promise<void> {
  _divider('2. 현재가 조회');

  // 단일 페어
  const tickers = await client.tickers.listByTradingPairs({ markets: 'KRW-BTC' });
  const t = tickers[0]!;
  console.log(`  마켓:         ${t.market}`);
  console.log(`  현재가:       ${fmtKrw(parseFloat(t.trade_price)).padStart(14)} KRW`);
  console.log(`  24h 거래대금: ${fmtKrw(parseFloat(t.acc_trade_price_24h)).padStart(14)} KRW`);
  const changeRate = parseFloat(t.signed_change_rate) * 100;
  console.log(`  전일 대비:    ${changeRate >= 0 ? '+' : ''}${changeRate.toFixed(2)}%`);

  // 여러 페어 동시 조회
  console.log();
  const tickers2 = await client.tickers.listByTradingPairs({ markets: 'KRW-BTC,KRW-ETH' });
  for (const tk of tickers2) {
    console.log(`  ${tk.market.padEnd(12)} 현재가: ${fmtKrw(parseFloat(tk.trade_price)).padStart(14)}`);
  }

  // 마켓 단위(KRW) 전체 조회
  console.log();
  const krwTickers = await client.tickers.listByQuoteCurrencies({ quote_currencies: 'KRW' });
  console.log(`  KRW 마켓 전체 티커 수: ${krwTickers.length}`);
}

// ---------------------------------------------------------------------------
// 3. 캔들 조회
// ---------------------------------------------------------------------------

async function getCandles(client: Upbit): Promise<void> {
  _divider('3. 캔들 조회');

  // 5분봉
  const candles = await client.candles.listMinutes(5, {
    market: 'KRW-BTC',
    count: 3,
  });
  console.log('  [5분봉]');
  console.log(
    `  ${'시각(KST)'.padEnd(22)} ${'시가'.padStart(14)} ${'종가'.padStart(14)} ${'거래량'.padStart(14)}`,
  );
  console.log(`  ${'-'.repeat(68)}`);
  for (const c of candles) {
    console.log(
      `  ${(c.candle_date_time_kst ?? 'N/A').padEnd(22)}` +
        ` ${fmtKrw(parseFloat(c.opening_price)).padStart(14)}` +
        ` ${fmtKrw(parseFloat(c.trade_price)).padStart(14)}` +
        ` ${parseFloat(c.candle_acc_trade_volume).toFixed(4).padStart(14)}`,
    );
  }

  // to 파라미터로 특정 시간대 조회
  console.log();
  const candlesTo = await client.candles.listMinutes(1, {
    market: 'KRW-BTC',
    to: '2025-01-01T00:00:00Z',
    count: 1,
  });
  console.log('  [to 파라미터 — 2025-01-01 이전 1분봉]');
  if (candlesTo.length) {
    const c = candlesTo[0]!;
    console.log(`  ${c.candle_date_time_kst}  종가: ${fmtKrw(parseFloat(c.trade_price)).padStart(14)}`);
  }

  // 일봉
  console.log();
  const days = await client.candles.listDays({ market: 'KRW-BTC', count: 3 });
  console.log('  [일봉]');
  for (const c of days) {
    console.log(
      `  ${(c.candle_date_time_kst ?? 'N/A').slice(0, 10)}  종가: ${fmtKrw(
        parseFloat(c.trade_price),
      ).padStart(14)}`,
    );
  }

  // 주봉
  console.log();
  const weeks = await client.candles.listWeeks({ market: 'KRW-BTC', count: 3 });
  console.log('  [주봉]');
  for (const c of weeks) {
    console.log(
      `  ${(c.candle_date_time_kst ?? 'N/A').slice(0, 10)}  종가: ${fmtKrw(
        parseFloat(c.trade_price),
      ).padStart(14)}`,
    );
  }

  // 월봉
  console.log();
  const months = await client.candles.listMonths({ market: 'KRW-BTC', count: 3 });
  console.log('  [월봉]');
  for (const c of months) {
    console.log(
      `  ${(c.candle_date_time_kst ?? 'N/A').slice(0, 10)}  종가: ${fmtKrw(
        parseFloat(c.trade_price),
      ).padStart(14)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 4. 최근 체결 내역 조회
// ---------------------------------------------------------------------------

async function getTrades(client: Upbit): Promise<void> {
  _divider('4. 최근 체결 내역');

  const trades = await client.trades.list({ market: 'KRW-BTC', count: 5 });
  console.log(
    `  ${'시각(UTC)'.padEnd(20)} ${'구분'.padStart(4)} ${'체결가'.padStart(14)} ${'체결량'.padStart(14)}`,
  );
  console.log(`  ${'-'.repeat(56)}`);
  for (const t of trades) {
    const side = t.ask_bid === 'BID' ? '매수' : '매도';
    console.log(
      `  ${t.trade_date_utc} ${(t.trade_time_utc ?? '').padEnd(9)}` +
        ` ${side.padStart(4)}` +
        ` ${fmtKrw(parseFloat(t.trade_price)).padStart(14)}` +
        ` ${parseFloat(t.trade_volume).toFixed(8).padStart(14)}`,
    );
  }

  // days_ago 파라미터로 과거 일자 체결 조회 (1~7일 전)
  console.log();
  const tradesAgo = await client.trades.list({ market: 'KRW-BTC', days_ago: 1, count: 3 });
  console.log('  [1일 전 체결 내역]');
  for (const t of tradesAgo) {
    const side = t.ask_bid === 'BID' ? '매수' : '매도';
    console.log(
      `  ${t.trade_date_utc} ${(t.trade_time_utc ?? '').padEnd(9)} ${side.padStart(4)} ${fmtKrw(
        parseFloat(t.trade_price),
      ).padStart(14)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 5. 호가 조회
// ---------------------------------------------------------------------------

async function getOrderbook(client: Upbit): Promise<void> {
  _divider('5. 호가 조회');

  const orderbooks = await client.orderbooks.list({ markets: 'KRW-BTC' });
  const ob = orderbooks[0]!;

  console.log(`  총 매도 잔량: ${parseFloat(ob.total_ask_size).toFixed(8)}`);
  console.log(`  총 매수 잔량: ${parseFloat(ob.total_bid_size).toFixed(8)}`);
  console.log();

  console.log(
    `  ${'매도호가'.padStart(14)} ${'매도잔량'.padStart(14)}   ${'매수호가'.padStart(
      14,
    )} ${'매수잔량'.padStart(14)}`,
  );
  console.log(`  ${'-'.repeat(62)}`);
  for (const u of ob.orderbook_units.slice(0, 5)) {
    console.log(
      `  ${fmtKrw(parseFloat(u.ask_price)).padStart(14)} ${parseFloat(u.ask_size).toFixed(8).padStart(14)}` +
        `   ${fmtKrw(parseFloat(u.bid_price)).padStart(14)} ${parseFloat(u.bid_size)
          .toFixed(8)
          .padStart(14)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 6. WebSocket 실시간 현재가 구독
// ---------------------------------------------------------------------------

async function subscribeWsTicker(client: Upbit): Promise<void> {
  _divider('6. WebSocket 실시간 현재가 구독');

  console.log('  실시간 현재가 수신 (3건):');
  let i = 0;
  for await (const event of client.wsStream.ticker(['KRW-BTC'])) {
    const e = event as ConnectPublicServerEvent.Ticker;
    const price = fmtKrw(parseFloat(e.trade_price!));
    const change = parseFloat(e.signed_change_rate!) * 100;
    console.log(
      `  [${i + 1}] ${e.code}` +
        `  현재가: ${price.padStart(14)}` +
        `  변동률: ${change >= 0 ? '+' : ''}${change.toFixed(2)}%`,
    );
    if (++i >= 3) break;
  }
}

// ---------------------------------------------------------------------------
// 7. WebSocket 실시간 호가 구독
// ---------------------------------------------------------------------------

async function subscribeWsOrderbook(client: Upbit): Promise<void> {
  _divider('7. WebSocket 실시간 호가 구독');

  for await (const event of client.wsStream.orderbook(['KRW-BTC'])) {
    const e = event as ConnectPublicServerEvent.Orderbook;
    const units = e.orderbook_units ?? [];
    const best = units[0];
    console.log(`  마켓:       ${e.code}`);
    console.log(`  매도 1호가: ${fmtKrw(parseFloat(best?.ask_price ?? '0')).padStart(14)}`);
    console.log(`  매수 1호가: ${fmtKrw(parseFloat(best?.bid_price ?? '0')).padStart(14)}`);
    break;
  }
}

// ---------------------------------------------------------------------------
// 8. WebSocket 실시간 캔들 구독
// ---------------------------------------------------------------------------

async function subscribeWsCandle(client: Upbit): Promise<void> {
  _divider('8. WebSocket 실시간 캔들 구독 (1초봉)');

  let i = 0;
  for await (const event of client.wsStream.candle(['KRW-BTC'], { interval: '1s' })) {
    const e = event as ConnectPublicServerEvent.WsCandleResponse;
    const open = fmtKrw(parseFloat(e.opening_price!));
    const close = fmtKrw(parseFloat(e.trade_price!));
    console.log(
      `  [${i + 1}] 마켓: ${e.code}` + `  시가: ${open.padStart(14)}` + `  종가: ${close.padStart(14)}`,
    );
    if (++i >= 3) break;
  }
}

// ---------------------------------------------------------------------------
// 실행
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit();

  await listMarkets(client);
  await getTicker(client);
  await getCandles(client);
  await getTrades(client);
  await getOrderbook(client);
  await subscribeWsTicker(client);
  await subscribeWsOrderbook(client);
  await subscribeWsCandle(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  시세 조회 시나리오 완료');
  console.log('='.repeat(60));
  console.log('\n  ※ 이 예제는 교육 목적으로 작성되었습니다.');
  console.log('    실제 투자에 사용할 경우 발생하는 손실에 대해 책임지지 않습니다.');
}

main().catch(console.error);
