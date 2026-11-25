// Auto-generated example — do not edit manually.
// Verify Travel Rule by Deposit UUID (POST /v1/travel_rule/deposit/uuid)
//
// Usage: npx tsx examples/travel-rule/verify-travelrule-by-uuid.ts
import Upbit from '@upbit-official/upbit-sdk';

async function verifyTravelruleByUuid(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.travelRule.verifyDepositByUuid({
    deposit_uuid: '5b871d34-fe38-4025-8f5c-9b22028f85d3',
    vasp_uuid: '8d4fe968-82b2-42e5-822f-3840a245f802',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await verifyTravelruleByUuid();
}

main().catch(console.error);
