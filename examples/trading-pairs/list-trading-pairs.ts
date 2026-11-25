// Auto-generated example — do not edit manually.
// List Trading Pairs (GET /v1/market/all)
//
// Usage: npx tsx examples/trading-pairs/list-trading-pairs.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listTradingPairs(): Promise<void> {
  const client = new Upbit();
  const result = await client.tradingPairs.list({
    is_details: false,
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listTradingPairs();
}

main().catch(console.error);
