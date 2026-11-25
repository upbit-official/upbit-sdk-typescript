// Auto-generated example — do not edit manually.
// Cancel Withdrawal (DELETE /v1/withdraws/coin)
//
// Usage: npx tsx examples/withdraws/cancel-withdrawal.ts
import Upbit from '@upbit-official/upbit-sdk';

async function cancelWithdrawal(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.withdraws.cancelWithdrawal({
    uuid: '9f432943-54e0-40b7-825f-b6fec8b42b79',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await cancelWithdrawal();
}

main().catch(console.error);
