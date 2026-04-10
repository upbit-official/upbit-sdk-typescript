// Auto-generated example — do not edit manually.
// List Deposits (GET /v1/deposits)
//
// Usage: npx tsx examples/deposits/list_deposits.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listDeposits(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  for await (const item of client.deposits.list({
    currency: 'KRW',
  })) {
    console.log(item);
  }
}

async function main(): Promise<void> {
  await listDeposits();
}

main().catch(console.error);
