// Auto-generated example — do not edit manually.
// List Orders by IDs (GET /v1/orders/uuids)
//
// Usage: npx tsx examples/orders/list-orders-by-ids.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listOrdersByIds(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.listByUuids({
    uuids: [
      '5d303952-8be9-41e6-915b-121a90026248',
      '3944c2c1-bd8c-441a-aa25-2370d08217a9',
      '5b95451b-971e-4e76-8f61-5ff441f078d5',
      '3b67e543-8ad3-48d0-8451-0dad315cae73',
    ],
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listOrdersByIds();
}

main().catch(console.error);
