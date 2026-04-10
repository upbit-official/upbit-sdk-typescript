// Auto-generated example — do not edit manually.
// List Tickers by Pairs (GET /v1/ticker)
//
// Usage: npx tsx examples/tickers/list_tickers.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listTickers(): Promise<void> {
  const client = new Upbit();
  const result = await client.tickers.listByTradingPairs({
    markets: 'KRW-BTC,KRW-ETH',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listTickers();
}

main().catch(console.error);
