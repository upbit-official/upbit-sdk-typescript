// Auto-generated example — do not edit manually.
// List Pair Trades (GET /v1/trades/ticks)
//
// Usage: npx tsx examples/trades/list_pair_trades.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listPairTrades(): Promise<void> {
  const client = new Upbit();
  const result = await client.trades.list({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listPairTrades();
}

main().catch(console.error);
