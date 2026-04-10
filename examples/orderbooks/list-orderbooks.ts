// Auto-generated example — do not edit manually.
// Get Orderbook (GET /v1/orderbook)
//
// Usage: npx tsx examples/orderbooks/list_orderbooks.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listOrderbooks(): Promise<void> {
  const client = new Upbit();
  const result = await client.orderbooks.list({
    markets: 'KRW-BTC,KRW-ETH',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listOrderbooks();
}

main().catch(console.error);
