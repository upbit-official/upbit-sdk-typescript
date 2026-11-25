// Auto-generated example — do not edit manually.
// List Withdrawal Allowed Addresses (GET /v1/withdraws/coin_addresses)
//
// Usage: npx tsx examples/withdraws/list-withdrawal-addresses.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listWithdrawalAddresses(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.withdraws.listCoinAddresses();
  console.log(result);
}

async function main(): Promise<void> {
  await listWithdrawalAddresses();
}

main().catch(console.error);
