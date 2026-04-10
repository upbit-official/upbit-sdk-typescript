// Auto-generated example — do not edit manually.
// Get Available Order Info (GET /v1/orders/chance)
//
// Usage: npx tsx examples/orders/available_order_information.ts
import Upbit from '@upbit-official/upbit-sdk';

async function availableOrderInformation(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.orders.retrieveChance({
    market: 'KRW-BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await availableOrderInformation();
}

main().catch(console.error);
