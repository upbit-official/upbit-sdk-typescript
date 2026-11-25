// Auto-generated example — do not edit manually.
// List Month Candles (GET /v1/candles/months)
//
// Usage: npx tsx examples/candles/list-candles-months.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listCandlesMonths(): Promise<void> {
  const client = new Upbit();
  const result = await client.candles.listMonths({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listCandlesMonths();
}

main().catch(console.error);
