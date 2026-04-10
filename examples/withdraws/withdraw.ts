// Auto-generated example — do not edit manually.
// Withdraw Digital Asset (POST /v1/withdraws/coin)
//
// Usage: npx tsx examples/withdraws/withdraw.ts
import Upbit from '@upbit-official/upbit-sdk';

async function withdraw(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.withdraws.createWithdrawal({
    currency: 'BTC',
    net_type: 'BTC',
    amount: '0.01',
    address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await withdraw();
}

main().catch(console.error);
