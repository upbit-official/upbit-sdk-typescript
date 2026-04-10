// Auto-generated example — do not edit manually.
// List Day Candles (GET /v1/candles/days)
//
// Usage: npx tsx examples/candles/list_candles_days.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listCandlesDays(): Promise<void> {
  const client = new Upbit();
  const result = await client.candles.listDays({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listCandlesDays();
}

main().catch(console.error);
