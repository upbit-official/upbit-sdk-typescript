// Auto-generated example — do not edit manually.
// Cancel Orders by IDs (DELETE /v1/orders/uuids)
//
// Usage: npx tsx examples/orders/cancel-orders-by-ids.ts
import Upbit from '@upbit-official/upbit-sdk';

async function cancelOrdersByIds(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.cancelByUuids({
    uuids: [
      'bbbb8e07-1689-4769-af3e-a117016623f8',
      '4312ba49-5f1a-4a01-9f3b-2d2bce17267e',
      'bdb49a54-de36-4eb4-a963-9c8d4337a9da',
    ],
  });
  console.log(result);
}

async function main(): Promise<void> {
  await cancelOrdersByIds();
}

main().catch(console.error);
