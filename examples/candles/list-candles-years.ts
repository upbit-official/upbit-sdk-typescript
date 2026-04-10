// Auto-generated example — do not edit manually.
// List Year Candles (GET /v1/candles/years)
//
// Usage: npx tsx examples/candles/list_candles_years.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listCandlesYears(): Promise<void> {
  const client = new Upbit();
  const result = await client.candles.listYears({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listCandlesYears();
}

main().catch(console.error);
