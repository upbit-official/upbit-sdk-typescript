// Auto-generated example — do not edit manually.
// Get Deposit (GET /v1/deposit)
//
// Usage: npx tsx examples/deposits/get-deposit.ts
import Upbit from '@upbit-official/upbit-sdk';

async function getDeposit(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.deposits.retrieve({
    uuid: '94332e99-3a87-4a35-ad98-28b0c969f830',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await getDeposit();
}

main().catch(console.error);
