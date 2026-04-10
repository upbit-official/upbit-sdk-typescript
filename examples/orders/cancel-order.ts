// Auto-generated example — do not edit manually.
// Cancel Order (DELETE /v1/order)
//
// Usage: npx tsx examples/orders/cancel_order.ts
import Upbit from '@upbit-official/upbit-sdk';

async function cancelOrder(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.cancel({
    uuid: 'cdd92199-2897-4e14-9448-f923320408ad',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await cancelOrder();
}

main().catch(console.error);
