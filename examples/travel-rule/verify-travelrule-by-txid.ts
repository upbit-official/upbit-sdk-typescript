// Auto-generated example — do not edit manually.
// Verify Travel Rule by Deposit TxID (POST /v1/travel_rule/deposit/txid)
//
// Usage: npx tsx examples/travel_rule/verify_travelrule_by_txid.ts
import Upbit from '@upbit-official/upbit-sdk';

async function verifyTravelruleByTxid(): Promise<void> {
  const client = new Upbit({
    accessKey: process.env['UPBIT_ACCESS_KEY'],
    secretKey: process.env['UPBIT_SECRET_KEY'],
  });
  const result = await client.travelRule.verifyDepositByTxid({
    vasp_uuid: '8d4fe968-82b2-42e5-822f-3840a245f802',
    txid: '5b871d34-fe38-4025-8f5c-9b22028f85d3',
    currency: 'ETH',
    net_type: 'ETH',
  });
  console.log(result);
}

async function main(): Promise<void> {
  await verifyTravelruleByTxid();
}

main().catch(console.error);
