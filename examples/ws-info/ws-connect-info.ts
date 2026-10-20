// Auto-generated example — do not edit manually.
// Connect to info WebSocket (GET /websocket/v1/info)
//
// Usage: npx tsx examples/ws-info/ws-connect-info.ts
import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// indicator
// ---------------------------------------------------------------------------
async function wsConnectInfoIndicator(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const stream = client.wsStream.indicator(['KRW-BTC'], {
    timeframe: '5m',
    indicators: [{ type: 'rsi', params: { period: 14 } }],
    format: 'DEFAULT',
  });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

// ---------------------------------------------------------------------------
// indicator_signal
// ---------------------------------------------------------------------------
async function wsConnectInfoIndicatorSignal(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const stream = client.wsStream.indicatorSignal(['KRW-BTC'], {
    timeframe: '5m',
    indicators: [
      { type: 'rsi', params: { period: 7 }, trigger: 'overbought', event_params: { threshold: 70 } },
    ],
    format: 'DEFAULT',
  });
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
async function wsConnectInfo(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const stream = client.wsStream.subscribeInfo({
    indicator: { codes: ['KRW-BTC'], timeframe: '5m', indicators: [{ type: 'rsi', params: { period: 14 } }] },
    indicatorSignal: {
      codes: ['KRW-BTC'],
      timeframe: '5m',
      indicators: [
        { type: 'rsi', params: { period: 7 }, trigger: 'overbought', event_params: { threshold: 70 } },
      ],
    },
  });
  let i = 0;
  for await (const event of stream) {
    console.log(event);
    if (++i >= 10) break;
  }
  stream.close();
}

async function main(): Promise<void> {
  await wsConnectInfoIndicator();
  await wsConnectInfoIndicatorSignal();
  await wsConnectInfo();
}

main().catch(console.error);
