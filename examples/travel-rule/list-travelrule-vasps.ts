// Auto-generated example — do not edit manually.
// List Travel Rule Supporting VASPs (GET /v1/travel_rule/vasps)
//
// Usage: npx tsx examples/travel-rule/list-travelrule-vasps.ts
import Upbit from '@upbit-official/upbit-sdk';

async function listTravelruleVasps(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.travelRule.listVasps();
  console.log(result);
}

async function main(): Promise<void> {
  await listTravelruleVasps();
}

main().catch(console.error);
