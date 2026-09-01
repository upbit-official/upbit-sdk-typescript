// Auto-generated example — do not edit manually.
// List Universal Transfers (GET /v1/pockets/universal_transfers)
//
// Usage: npx tsx examples/pockets/list_universal_transfers.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listUniversalTransfers(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.pockets.listUniversalTransfers({
    states: ['processing', 'done'],
    currency: 'XRP',
    limit: 2,
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listUniversalTransfers();
}

main().catch(console.error);
