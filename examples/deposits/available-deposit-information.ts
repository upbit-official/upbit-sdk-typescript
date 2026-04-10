// Auto-generated example — do not edit manually.
// Get Available Deposit Information (GET /v1/deposits/chance/coin)
//
// Usage: npx tsx examples/deposits/available_deposit_information.ts
import Upbit from '@upbit-official/upbit-sdk';

async function availableDepositInformation(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.deposits.retrieveChance({
    currency: 'BTC',
    net_type: 'BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await availableDepositInformation();
}

main().catch(console.error);
