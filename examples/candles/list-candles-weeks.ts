// Auto-generated example — do not edit manually.
// List Week Candles (GET /v1/candles/weeks)
//
// Usage: npx tsx examples/candles/list_candles_weeks.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listCandlesWeeks(): Promise<void> {
  const client = new Upbit();
  const result = await client.candles.listWeeks({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listCandlesWeeks();
}

main().catch(console.error);
