// Auto-generated example — do not edit manually.
// List Minute Candles (GET /v1/candles/minutes/{unit})
//
// Usage: npx tsx examples/candles/list_candles_minutes.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listCandlesMinutes(): Promise<void> {
  const client = new Upbit();
  const result = await client.candles.listMinutes(15, {
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listCandlesMinutes();
}

main().catch(console.error);
