// Auto-generated example — do not edit manually.
// List Withdrawals (GET /v1/withdraws)
//
// Usage: npx tsx examples/withdraws/list_withdrawals.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listWithdrawals(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  for await (const item of client.withdraws.list({
    currency: 'XRP',
    state: 'DONE',
  })) {
    console.log(item);
  }
}

async function main(): Promise<void> {
  await listWithdrawals();
}

main().catch(console.error);
