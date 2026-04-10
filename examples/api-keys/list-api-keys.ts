// Auto-generated example — do not edit manually.
// List API Keys (GET /v1/api_keys)
//
// Usage: npx tsx examples/api_keys/list_api_keys.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listApiKeys(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.apiKeys.list();
  console.log(result);
}

async function main(): Promise<void> {
  await listApiKeys();
}

main().catch(console.error);
