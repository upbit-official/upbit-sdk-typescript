// Auto-generated example — do not edit manually.
// List Deposit Addresses (GET /v1/deposits/coin_addresses)
//
// Usage: npx tsx examples/deposits/list-deposit-addresses.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listDepositAddresses(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.deposits.listCoinAddresses();
  console.log(result);
}

async function main(): Promise<void> {
  await listDepositAddresses();
}

main().catch(console.error);
