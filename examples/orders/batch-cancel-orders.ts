// Auto-generated example — do not edit manually.
// Batch Cancel Orders (DELETE /v1/orders/open)
//
// Usage: npx tsx examples/orders/batch_cancel_orders.ts
import Upbit from '@upbit-official/upbit-sdk';

async function batchCancelOrders(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.cancelOpen({
    quote_currencies: 'KRW,BTC',
    cancel_side: 'all',
    excluded_pairs: 'KRW-ETH,ETH-XRP',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await batchCancelOrders();
}

main().catch(console.error);
