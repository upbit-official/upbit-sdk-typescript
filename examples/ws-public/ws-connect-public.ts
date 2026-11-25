// Auto-generated example — do not edit manually.
// Connect to public WebSocket (GET /websocket/v1)
//
// Usage: npx tsx examples/ws-public/ws-connect-public.ts
// Add --list-subscriptions to run the subscription query independently.
import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// ticker
// ---------------------------------------------------------------------------
async function wsConnectPublicTicker(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.ticker(['KRW-BTC', 'KRW-ETH']);
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// trade
// ---------------------------------------------------------------------------
async function wsConnectPublicTrade(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.trade(['KRW-BTC', 'KRW-ETH']);
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// orderbook
// ---------------------------------------------------------------------------
async function wsConnectPublicOrderbook(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.orderbook(['KRW-BTC', 'KRW-ETH']);
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.1s
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle1s(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC'], { interval: '1s' });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.1m
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle1m(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC']);
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.3m
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle3m(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC'], { interval: '3m' });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.5m
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle5m(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC'], { interval: '5m' });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.10m
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle10m(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC'], { interval: '10m' });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.15m
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle15m(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC'], { interval: '15m' });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.30m
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle30m(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC'], { interval: '30m' });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.60m
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle60m(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC'], { interval: '60m' });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// candle.240m
// ---------------------------------------------------------------------------
async function wsConnectPublicCandle240m(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.candle(['KRW-BTC'], { interval: '240m' });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// multi-type
// ---------------------------------------------------------------------------
async function wsConnectPublic(): Promise<void> {
  const client = new Upbit();
  const stream = client.wsStream.subscribe({
    ticker: ['KRW-BTC', 'KRW-ETH'],
    trade: ['KRW-BTC', 'KRW-ETH'],
    orderbook: ['KRW-BTC', 'KRW-ETH'],
    candle: { codes: ['KRW-BTC'], interval: '1s' },
  });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

async function wsConnectPublicListSubscriptions(): Promise<void> {
  const client = new Upbit();
  let resolveReady!: () => void;
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });
  const stream = client.wsStream.ticker(['KRW-BTC', 'KRW-ETH'], { onReady: resolveReady });
  const iterator = stream[Symbol.asyncIterator]();
  const first = iterator.next();
  // Observe a failed or closed iterator while waiting, even when there are no events.
  const failure = first.then((result) => {
    if (result.done) throw new Error('WebSocket closed before the query completed');
    return new Promise<never>(() => {});
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const readyTimeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('WebSocket readiness timed out')), 5000);
    });
    await Promise.race([ready, failure, readyTimeout]);
    if (timer !== undefined) clearTimeout(timer);
    console.log(await Promise.race([stream.listSubscriptions(5000), failure]));
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    stream.close();
    await first.catch(() => {});
    await iterator.return(undefined);
  }
}

async function main(): Promise<void> {
  if (process.argv.includes('--list-subscriptions')) {
    await wsConnectPublicListSubscriptions();
    return;
  }
  await wsConnectPublicTicker();
  await wsConnectPublicTrade();
  await wsConnectPublicOrderbook();
  await wsConnectPublicCandle1s();
  await wsConnectPublicCandle1m();
  await wsConnectPublicCandle3m();
  await wsConnectPublicCandle5m();
  await wsConnectPublicCandle10m();
  await wsConnectPublicCandle15m();
  await wsConnectPublicCandle30m();
  await wsConnectPublicCandle60m();
  await wsConnectPublicCandle240m();
  await wsConnectPublic();
}

main().catch(console.error);
