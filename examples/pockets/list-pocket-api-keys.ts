// Auto-generated example — do not edit manually.
// List Pocket API Keys (GET /v1/pockets/api_keys)
//
// Usage: npx tsx examples/pockets/list_pocket_api_keys.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listPocketApiKeys(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.pockets.listAPIKeys({
    uuids: ['9ca023a5-851b-4fec-9f0a-48cd83c2eaae'],
    include_expired: false,
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listPocketApiKeys();
}

main().catch(console.error);
