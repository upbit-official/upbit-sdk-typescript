// Auto-generated example — do not edit manually.
// Withdraw KRW (POST /v1/withdraws/krw)
//
// Usage: npx tsx examples/withdraws/withdraw_krw.ts
import Upbit from '@upbit-official/upbit-sdk';

async function withdrawKrw(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.withdraws.createKrwWithdrawal({
    amount: '10000',
    two_factor_type: 'naver',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await withdrawKrw();
}

main().catch(console.error);
