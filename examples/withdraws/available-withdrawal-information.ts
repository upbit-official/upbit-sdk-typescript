// Auto-generated example — do not edit manually.
// Get Available Withdrawal Information (GET /v1/withdraws/chance)
//
// Usage: npx tsx examples/withdraws/available_withdrawal_information.ts
import Upbit from '@upbit-official/upbit-sdk';

async function availableWithdrawalInformation(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.withdraws.retrieveChance({
    currency: 'BTC',
    net_type: 'BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await availableWithdrawalInformation();
}

main().catch(console.error);
