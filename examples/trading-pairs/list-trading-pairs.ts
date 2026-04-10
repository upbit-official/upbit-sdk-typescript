// Auto-generated example — do not edit manually.
// List Trading Pairs (GET /v1/market/all)
//
// Usage: npx tsx examples/trading_pairs/list_trading_pairs.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listTradingPairsDeafult(): Promise<void> {
  const client = new Upbit();
  const result = await client.tradingPairs.list({
    is_details: false,
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listTradingPairsDeafult();
}

main().catch(console.error);
