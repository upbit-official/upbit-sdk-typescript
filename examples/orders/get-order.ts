// Auto-generated example — do not edit manually.
// Get Order (GET /v1/order)
//
// Usage: npx tsx examples/orders/get_order.ts
import Upbit from '@upbit-official/upbit-sdk';

async function getOrder(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.retrieve({
    uuid: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
  });
  console.log(result);
}

async function getOrderByIdentifier(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.retrieve({
    identifier: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await getOrder();
  await getOrderByIdentifier();
}

main().catch(console.error);
