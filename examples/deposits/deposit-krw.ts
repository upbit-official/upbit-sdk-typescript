// Auto-generated example — do not edit manually.
// Deposit KRW (POST /v1/deposits/krw)
//
// Usage: npx tsx examples/deposits/deposit_krw.ts
import Upbit from '@upbit-official/upbit-sdk';

async function depositKrw(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.deposits.depositKrw({
    amount: '10000',
    two_factor_type: 'naver',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await depositKrw();
}

main().catch(console.error);
