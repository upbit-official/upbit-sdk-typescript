// Auto-generated example — do not edit manually.
// Transfer (POST /v1/pockets/transfers)
//
// Usage: npx tsx examples/pockets/transfer.ts
import Upbit from '@upbit-official/upbit-sdk';

async function transfer(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.pockets.transfer({
    to: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
    currency: 'XRP',
    amount: '10.00',
    identifier: 'unique_transfer_id_20260531_01',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await transfer();
}

main().catch(console.error);
