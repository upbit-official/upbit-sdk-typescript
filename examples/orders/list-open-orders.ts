// Auto-generated example — do not edit manually.
// List Open Orders (GET /v1/orders/open)
//
// Usage: npx tsx examples/orders/list_open_orders.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listOpenOrders(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  for await (const item of client.orders.listOpen({
    market: 'KRW-BTC',
    states: ['wait', 'watch'],
  })) {
    console.log(item);
  }
}

async function main(): Promise<void> {
  await listOpenOrders();
}

main().catch(console.error);
