// Auto-generated example — do not edit manually.
// List Second Candles (GET /v1/candles/seconds)
//
// Usage: npx tsx examples/candles/list_candles_seconds.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listCandlesSeconds(): Promise<void> {
  const client = new Upbit();
  const result = await client.candles.listSeconds({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listCandlesSeconds();
}

main().catch(console.error);
