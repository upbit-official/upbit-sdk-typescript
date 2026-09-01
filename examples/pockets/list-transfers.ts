// Auto-generated example — do not edit manually.
// List Transfers (GET /v1/pockets/transfers)
//
// Usage: npx tsx examples/pockets/list_transfers.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listTransfers(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.pockets.listTransfers({
    direction: 'out',
    currency: 'XRP',
    limit: 2,
  });
  console.log(result);
}

async function main(): Promise<void> {
  await listTransfers();
}

main().catch(console.error);
