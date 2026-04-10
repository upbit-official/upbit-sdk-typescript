// Auto-generated example — do not edit manually.
// Get Deposit/Withdrawal Service Status (GET /v1/status/wallet)
//
// Usage: npx tsx examples/wallet_status/get_service_status.ts
import Upbit from '@upbit-official/upbit-sdk';

async function getServiceStatus(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.walletStatus.list();
  console.log(result);
}

async function main(): Promise<void> {
  await getServiceStatus();
}

main().catch(console.error);
