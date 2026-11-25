// Auto-generated example — do not edit manually.
// Get Sub-Pocket Balance (GET /v1/pockets/assets)
//
// Usage: npx tsx examples/pockets/get-sub-pocket-balance.ts
import Upbit from '@upbit-official/upbit-sdk';

async function getSubPocketBalance(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.pockets.retrieveBalance({
    uuid: '9ca023a5-851b-4fec-9f0a-48cd83c2eaae',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await getSubPocketBalance();
}

main().catch(console.error);
