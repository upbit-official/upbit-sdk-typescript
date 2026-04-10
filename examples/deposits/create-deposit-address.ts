// Auto-generated example — do not edit manually.
// Create Deposit Address (POST /v1/deposits/generate_coin_address)
//
// Usage: npx tsx examples/deposits/create_deposit_address.ts
import Upbit from '@upbit-official/upbit-sdk';

async function createDepositAddress(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.deposits.createCoinAddress({
    currency: 'BTC',
    net_type: 'BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await createDepositAddress();
}

main().catch(console.error);
