// Auto-generated example — do not edit manually.
// List Pockets (GET /v1/pockets)
//
// Usage: npx tsx examples/pockets/list_pockets.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listPockets(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.pockets.list();
  console.log(result);
}

async function main(): Promise<void> {
  await listPockets();
}

main().catch(console.error);
