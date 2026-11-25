// Auto-generated example — do not edit manually.
// Cancel and New Order (POST /v1/orders/cancel_and_new)
//
// Usage: npx tsx examples/orders/cancel-and-new-order.ts
import Upbit from '@upbit-official/upbit-sdk';

async function cancelAndNewOrder(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.cancelAndNew({
    prev_order_uuid: 'ad217e24-ed02-469c-9b30-c08dbbda6908',
    new_ord_type: 'limit',
    new_volume: '1',
    new_price: '100000000',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await cancelAndNewOrder();
}

main().catch(console.error);
