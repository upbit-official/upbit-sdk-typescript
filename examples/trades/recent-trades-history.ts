// Auto-generated example — do not edit manually.
// Recent Trades History (GET /v1/trades/ticks)
//
// Usage: npx tsx examples/trades/recent_trades_history.ts
import Upbit from '@upbit-official/upbit-sdk';

async function recentTradesHistory(): Promise<void> {
  const client = new Upbit();
  const result = await client.trades.list({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await recentTradesHistory();
}

main().catch(console.error);
