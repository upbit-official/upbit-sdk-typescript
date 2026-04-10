// Auto-generated example — do not edit manually.
// Get Deposit Address (GET /v1/deposits/coin_address)
//
// Usage: npx tsx examples/deposits/get_deposit_address.ts
import Upbit from '@upbit-official/upbit-sdk';

async function getDepositAddress(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.deposits.retrieveCoinAddress({
    currency: 'BTC',
    net_type: 'BTC',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await getDepositAddress();
}

main().catch(console.error);
