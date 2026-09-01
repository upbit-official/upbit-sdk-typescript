/**
 * Deposit Management Scenario (SG — Singapore).
 *
 * Demonstrates deposit management features using the Upbit Exchange API
 * on the Singapore (SG) environment.
 *   - List deposit addresses
 *   - Retrieve specific deposit address
 *   - Create deposit address
 *   - Retrieve deposit chance
 *   - List deposit history
 *   - Retrieve individual deposit (by UUID/TxID)
 *   - List Travel Rule supported VASPs
 *   - Verify Travel Rule (by deposit UUID)
 *
 * Dry run (default):
 *     Queries deposit info only. No addresses created.
 *     Safe to run immediately for testing.
 *
 * Live execution (DRY_RUN=false):
 *     Creates a deposit address and runs Travel Rule verification.
 *     (Travel Rule verification requires an actual deposit UUID and VASP UUID.)
 *
 * Usage:
 *     # Dry run (default) — queries only
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/deposits.ts
 *
 *     # Live execution — includes address creation and travel rule verification
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/deposits.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

// Set DRY_RUN=false to enable write operations
const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

// ---------------------------------------------------------------------------
// 1. List Deposit Addresses
// ---------------------------------------------------------------------------

async function listDepositAddresses(client: Upbit): Promise<void> {
  _divider('1. Deposit Addresses');

  const addresses = await client.deposits.listCoinAddresses();
  if (!addresses.length) {
    console.log('  No deposit addresses found.');
    return;
  }

  console.log(`  ${'Currency'.padEnd(8)} ${'Network'.padEnd(8)} Address`);
  console.log(`  ${'-'.repeat(50)}`);
  for (const addr of addresses.slice(0, 10)) {
    const depositAddr = addr.deposit_address || '(not created)';
    console.log(`  ${addr.currency.padEnd(8)} ${(addr.net_type ?? '').padEnd(8)} ${depositAddr}`);
  }
}

// ---------------------------------------------------------------------------
// 2. Retrieve Deposit Address
// ---------------------------------------------------------------------------

async function retrieveDepositAddress(
  client: Upbit,
  currency: string = 'BTC',
  netType: string = 'BTC',
): Promise<void> {
  _divider(`2. ${currency} Deposit Address`);

  try {
    const address = await client.deposits.retrieveCoinAddress({
      currency,
      net_type: netType,
    });
    if (address.deposit_address) {
      console.log(`  Currency: ${address.currency}`);
      console.log(`  Network:  ${address.net_type}`);
      console.log(`  Address:  ${address.deposit_address}`);
      if (address.secondary_address) {
        console.log(`  Memo/Tag: ${address.secondary_address}`);
      }
    } else {
      console.log(`  ${currency} deposit address has not been created yet.`);
    }
  } catch (e) {
    console.log(`  Failed to retrieve deposit address: ${e}`);
  }
}

// ---------------------------------------------------------------------------
// 3. Create Deposit Address
// ---------------------------------------------------------------------------

async function createDepositAddress(
  client: Upbit,
  currency: string = 'USDT',
  netType: string = 'TRX',
): Promise<void> {
  _divider(`3. Create ${currency}(${netType}) Deposit Address`);

  if (DRY_RUN) {
    console.log('  [SKIPPED] Dry run mode — no address created.');
    console.log(`  Target: ${currency} (${netType})`);
    return;
  }

  try {
    const result = await client.deposits.createCoinAddress({
      currency,
      net_type: netType,
    });

    if ('deposit_address' in result) {
      // Address returned immediately
      console.log(`  Currency: ${result.currency}`);
      console.log(`  Network:  ${result.net_type}`);
      console.log(`  Address:  ${result.deposit_address}`);
      if (result.secondary_address) {
        console.log(`  Memo/Tag: ${result.secondary_address}`);
      }
    } else {
      // Address creation requested asynchronously (GenerateCoinAddressResponse)
      console.log(`  Request status: ${result.success}`);
      console.log(`  Message:        ${result.message}`);
    }
  } catch (e) {
    console.log(`  Failed to create deposit address: ${e}`);
  }
}

// ---------------------------------------------------------------------------
// 4. Deposit Chance
// ---------------------------------------------------------------------------

async function retrieveDepositChance(
  client: Upbit,
  currency: string = 'BTC',
  netType: string = 'BTC',
): Promise<void> {
  _divider(`4. ${currency} Deposit Chance`);

  const chance = await client.deposits.retrieveChance({
    currency,
    net_type: netType,
  });
  console.log(`  Depositable:    ${chance.is_deposit_possible ? 'Yes' : 'No'}`);
  console.log(`  Min Amount:     ${chance.minimum_deposit_amount}`);
  console.log(`  Confirmations:  ${chance.minimum_deposit_confirmations}`);
  if (!chance.is_deposit_possible) {
    console.log(`  Reason:         ${chance.deposit_impossible_reason}`);
  }
}

// ---------------------------------------------------------------------------
// 5. Deposit History
// ---------------------------------------------------------------------------

async function listDeposits(client: Upbit): Promise<void> {
  _divider('5. Deposit History');

  const depositsPage = await client.deposits.list({ limit: 5 });
  const deposits = depositsPage.getPaginatedItems();
  if (!deposits.length) {
    console.log('  No deposits found.');
    return;
  }

  console.log(`  ${'UUID'.padStart(10)} ${'Coin'.padEnd(6)} ${'Amount'.padStart(14)} ${'State'.padEnd(24)}`);
  console.log(`  ${'-'.repeat(60)}`);
  for (const d of deposits) {
    console.log(
      `  ${(d.uuid.slice(0, 8) + '...').padStart(10)} ${d.currency.padEnd(6)} ${d.amount.padStart(
        14,
      )} ${d.state.padEnd(24)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 6. Retrieve Individual Deposit
// ---------------------------------------------------------------------------

async function retrieveDeposit(client: Upbit): Promise<void> {
  _divider('6. Retrieve Individual Deposit');

  // Retrieve most recent deposit (called without uuid/txid)
  try {
    const deposit = await client.deposits.retrieve();
    console.log(`  UUID:     ${deposit.uuid}`);
    console.log(`  Currency: ${deposit.currency}`);
    console.log(`  Amount:   ${deposit.amount}`);
    console.log(`  State:    ${deposit.state}`);
    if (deposit.txid) {
      console.log(`  TxID:     ${deposit.txid}`);
    }

    // Re-retrieve by UUID
    console.log();
    const same = await client.deposits.retrieve({ uuid: deposit.uuid });
    console.log(`  Re-query by UUID state: ${same.state}`);

    // Re-retrieve by TxID
    if (deposit.txid) {
      const sameByTxid = await client.deposits.retrieve({ txid: deposit.txid, currency: deposit.currency });
      console.log(`  Re-query by TxID state: ${sameByTxid.state}`);
    }
  } catch (e) {
    console.log(`  Failed to retrieve deposit: ${e}`);
  }
}

// ---------------------------------------------------------------------------
// 7. Travel Rule VASPs
// ---------------------------------------------------------------------------

async function listTravelRuleVasps(client: Upbit): Promise<void> {
  _divider('7. Travel Rule Supported VASPs');

  const vasps = await client.travelRule.listVasps();
  console.log(`  Total VASPs: ${vasps.length}\n`);

  console.log(`  ${'VASP Name'.padEnd(20)} UUID`);
  console.log(`  ${'-'.repeat(50)}`);
  for (const v of vasps.slice(0, 10)) {
    console.log(`  ${v.vasp_name.padEnd(20)} ${v.vasp_uuid}`);
  }

  if (vasps.length > 10) {
    console.log(`  ... and ${vasps.length - 10} more`);
  }
}

// ---------------------------------------------------------------------------
// 8. Verify Travel Rule
// ---------------------------------------------------------------------------

async function verifyTravelRule(
  client: Upbit,
  depositUuid: string = '<your_deposit_uuid>',
  vaspUuid: string = '<deposit_vasp_uuid>',
): Promise<void> {
  _divider('8. Verify Travel Rule');

  console.log(`  Deposit UUID: ${depositUuid}`);
  console.log(`  VASP UUID:    ${vaspUuid}`);

  if (DRY_RUN) {
    console.log('\n  [SKIPPED] Dry run mode — travel rule verification skipped.');
    return;
  }

  if (depositUuid.startsWith('<')) {
    console.log('\n  [SKIPPED] Deposit UUID not set.');
    console.log('  Update the depositUuid in the code before running.');
    return;
  }

  if (vaspUuid.startsWith('<')) {
    console.log('\n  [SKIPPED] VASP UUID not set.');
    console.log('  Update the vaspUuid in the code before running.');
    return;
  }

  try {
    const result = await client.travelRule.verifyDepositByUuid({
      deposit_uuid: depositUuid,
      vasp_uuid: vaspUuid,
    });
    console.log(`  Deposit UUID:        ${result.deposit_uuid}`);
    console.log(`  Deposit State:       ${result.deposit_state}`);
    console.log(`  Verification Result: ${result.verification_result}`);
  } catch (e) {
    console.log(`  Failed to verify travel rule: ${e}`);
  }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit({ environment: 'sg' });

  await listDepositAddresses(client);
  await retrieveDepositAddress(client);
  await createDepositAddress(client);
  await retrieveDepositChance(client);
  await listDeposits(client);
  await retrieveDeposit(client);
  await listTravelRuleVasps(client);
  await verifyTravelRule(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  Deposit management scenario completed (SG)');
  console.log('='.repeat(60));
  console.log('\n  * This example is for educational purposes only.');
  console.log('    Use at your own risk for actual trading.');
}

main().catch(console.error);
