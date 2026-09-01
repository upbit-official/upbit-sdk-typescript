/**
 * Withdrawal Management Scenario (SG — Singapore).
 *
 * Demonstrates withdrawal management features using the Upbit Exchange API
 * on the Singapore (SG) environment.
 *   - List registered withdrawal addresses
 *   - Check wallet service status
 *   - Retrieve withdrawal chance
 *   - List withdrawal history
 *   - Retrieve individual withdrawal
 *   - Crypto withdrawal
 *
 * NOTE: SG does not support fiat (SGD) withdrawal via API.
 *       Only crypto withdrawals are available.
 *
 * Dry run (default):
 *     Queries withdrawal info only. No withdrawals executed.
 *     Safe to run immediately for testing.
 *
 * Live execution (DRY_RUN=false):
 *     Shows withdrawal details but does not execute unless the address is set.
 *     Withdrawals are irreversible. Wrong address = lost funds.
 *
 * Usage:
 *     # Dry run (default) — queries only
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/withdrawals.ts
 *
 *     # Live execution — withdrawal info (actual withdrawal requires code edit)
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/withdrawals.ts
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
// 1. Registered Withdrawal Addresses
// ---------------------------------------------------------------------------

async function listWithdrawalAddresses(client: Upbit): Promise<void> {
  _divider('1. Registered Withdrawal Addresses');

  const addresses = await client.withdraws.listCoinAddresses();
  if (!addresses.length) {
    console.log('  No withdrawal addresses registered.');
    console.log('  Register withdrawal addresses on the Upbit SG website first.');
    return;
  }

  console.log(`  ${'Currency'.padEnd(8)} ${'Network'.padEnd(8)} ${'Exchange'.padEnd(12)} Address`);
  console.log(`  ${'-'.repeat(60)}`);
  for (const addr of addresses.slice(0, 10)) {
    const exchange = addr.exchange_name || '-';
    console.log(
      `  ${addr.currency.padEnd(8)} ${addr.net_type.padEnd(8)} ${exchange.padEnd(12)} ${
        addr.withdraw_address
      }`,
    );
  }
}

// ---------------------------------------------------------------------------
// 2. Wallet Service Status
// ---------------------------------------------------------------------------

async function checkWalletStatus(client: Upbit): Promise<void> {
  _divider('2. Wallet Service Status');

  const wallets = await client.walletStatus.list();

  const targetCurrencies = new Set(['BTC', 'ETH', 'USDT']);
  const filtered = wallets.filter((w) => targetCurrencies.has(w.currency));

  console.log(`  Total wallets: ${wallets.length}`);
  console.log(`\n  ${'Currency'.padEnd(8)} ${'Network'.padEnd(10)} ${'Wallet'.padEnd(12)} Block`);
  console.log(`  ${'-'.repeat(48)}`);
  for (const w of filtered) {
    console.log(
      `  ${w.currency.padEnd(8)} ${w.net_type.padEnd(10)} ${w.wallet_state.padEnd(12)} ${
        w.block_state ?? ''
      }`,
    );
  }
}

// ---------------------------------------------------------------------------
// 3. Withdrawal Chance
// ---------------------------------------------------------------------------

async function checkWithdrawalChance(
  client: Upbit,
  currency: string = 'BTC',
  netType: string = 'BTC',
): Promise<void> {
  _divider(`3. ${currency} Withdrawal Chance`);

  const chance = await client.withdraws.retrieveChance({ currency, net_type: netType });
  console.log(`  Balance:       ${chance.account.balance}`);
  console.log(`  Withdraw Fee:  ${chance.currency.withdraw_fee}`);
  console.log(`  Min Amount:    ${chance.withdraw_limit.minimum}`);
  console.log(
    `  Daily Remain:  ${chance.withdraw_limit.remaining_daily_fiat} ${chance.withdraw_limit.fiat_currency}`,
  );
}

// ---------------------------------------------------------------------------
// 4. Withdrawal History
// ---------------------------------------------------------------------------

async function listWithdrawals(client: Upbit): Promise<void> {
  _divider('4. Withdrawal History');

  const withdrawalsPage = await client.withdraws.list({ limit: 5 });
  const withdrawals = withdrawalsPage.getPaginatedItems();
  if (!withdrawals.length) {
    console.log('  No withdrawals found.');
    return;
  }

  console.log(`  ${'UUID'.padStart(10)} ${'Coin'.padEnd(6)} ${'Amount'.padStart(14)} ${'State'.padEnd(12)}`);
  console.log(`  ${'-'.repeat(50)}`);
  for (const w of withdrawals) {
    console.log(
      `  ${(w.uuid.slice(0, 8) + '...').padStart(10)} ${w.currency.padEnd(6)} ${w.amount.padStart(
        14,
      )} ${w.state.padEnd(12)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 5. Retrieve Individual Withdrawal
// ---------------------------------------------------------------------------

async function retrieveWithdrawal(client: Upbit): Promise<void> {
  _divider('5. Retrieve Individual Withdrawal');

  // Retrieve most recent withdrawal (called without uuid/txid)
  try {
    const withdrawal = await client.withdraws.retrieve();
    console.log(`  UUID:     ${withdrawal.uuid}`);
    console.log(`  Currency: ${withdrawal.currency}`);
    console.log(`  Amount:   ${withdrawal.amount}`);
    console.log(`  State:    ${withdrawal.state}`);
    if (withdrawal.txid) {
      console.log(`  TxID:     ${withdrawal.txid}`);
    }
  } catch (e) {
    console.log(`  Failed to retrieve (may have no withdrawal history): ${e}`);
  }
}

// ---------------------------------------------------------------------------
// 6. Crypto Withdrawal
// ---------------------------------------------------------------------------

async function withdrawCoin(
  client: Upbit,
  currency: string = 'USDT',
  netType: string = 'TRX',
  amount: string = '0.001',
  address: string = '<your_withdrawal_address>',
): Promise<void> {
  _divider('6. Crypto Withdrawal');

  console.log(`  Currency: ${currency}`);
  console.log(`  Network:  ${netType}`);
  console.log(`  Amount:   ${amount}`);
  console.log(`  Address:  ${address}`);

  if (DRY_RUN) {
    console.log('\n  [SKIPPED] Dry run mode — no withdrawal executed.');
    return;
  }

  if (address.startsWith('<')) {
    console.log('\n  [SKIPPED] Withdrawal address not set.');
    console.log('  Edit the address in the code before running.');
    return;
  }

  const result = await client.withdraws.createWithdrawal({
    currency,
    net_type: netType,
    amount,
    address,
    transaction_type: 'default',
  });
  console.log(`\n  Withdrawal UUID: ${result.uuid}`);
  console.log(`  State:           ${result.state}`);
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const client = new Upbit({ environment: 'sg' });

  await listWithdrawalAddresses(client);
  await checkWalletStatus(client);
  await checkWithdrawalChance(client);
  await listWithdrawals(client);
  await retrieveWithdrawal(client);
  await withdrawCoin(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  Withdrawal management scenario completed (SG)');
  console.log('='.repeat(60));
  console.log('\n  * This example is for educational purposes only.');
  console.log('    Use at your own risk for actual trading.');
}

main().catch(console.error);
