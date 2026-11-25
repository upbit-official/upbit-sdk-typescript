// Auto-generated example — do not edit manually.
// List Closed Orders (GET /v1/orders/closed)
//
// Usage: npx tsx examples/orders/list-closed-orders.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listClosedOrders(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.listClosed({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listClosedOrders();
}

main().catch(console.error);
