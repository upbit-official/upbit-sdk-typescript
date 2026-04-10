// Auto-generated example — do not edit manually.
// List Orderbook Instruments (GET /v1/orderbook/instruments)
//
// Usage: npx tsx examples/orderbooks/list_orderbook_instruments.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listOrderbookInstruments(): Promise<void> {
  const client = new Upbit();
  const result = await client.orderbooks.listInstruments({
    markets: 'KRW-BTC,KRW-ETH',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listOrderbookInstruments();
}

main().catch(console.error);
