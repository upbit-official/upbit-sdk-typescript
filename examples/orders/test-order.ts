// Auto-generated example — do not edit manually.
// Test Order Creation (POST /v1/orders/test)
//
// Usage: npx tsx examples/orders/test_order.ts
import Upbit from '@upbit-official/upbit-sdk';

async function testOrder(): Promise<void> {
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
  await testOrder();
}

main().catch(console.error);
