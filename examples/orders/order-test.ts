// Auto-generated example — do not edit manually.
// Test Order (POST /v1/orders/test)
//
// Usage: npx tsx examples/orders/order-test.ts
import Upbit from '@upbit-official/upbit-sdk';

async function orderTest(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.testCreate({
    market: 'KRW-BTC',
    side: 'bid',
    volume: '1',
    price: '14000000',
    ord_type: 'limit',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await orderTest();
}

main().catch(console.error);
