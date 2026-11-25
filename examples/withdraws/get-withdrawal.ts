// Auto-generated example — do not edit manually.
// Get Withdrawal (GET /v1/withdraw)
//
// Usage: npx tsx examples/withdraws/get-withdrawal.ts
import Upbit from '@upbit-official/upbit-sdk';

async function getWithdrawal(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.withdraws.retrieve({
    currency: 'BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await getWithdrawal();
}

main().catch(console.error);
