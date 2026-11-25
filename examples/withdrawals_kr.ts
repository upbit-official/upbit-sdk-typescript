/**
 * 출금 관리 시나리오.
 *
 * 업비트 Exchange API를 사용하여 출금 관리 기능을 확인하는 예제입니다.
 *   - 출금 허용 주소 목록 조회
 *   - 입출금 서비스 상태 확인
 *   - 출금 가능 정보 조회
 *   - 출금 내역 조회 (목록/개별)
 *   - 디지털 자산 출금
 *   - 원화(KRW) 출금
 *
 * Dry run (기본): 조회만. 실제 실행 (DRY_RUN=false): 기본 10,000원·kakao로 원화 출금 요청. 디지털 자산 출금은 주소 입력 필요.
 *
 * 실행:
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples/withdrawals_kr.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';
const fmtKrw = (v: number) => v.toLocaleString('ko-KR', { maximumFractionDigits: 0 });

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

async function listWithdrawalAddresses(client: Upbit): Promise<void> {
  _divider('1. 출금 허용 주소 목록');
  const addresses = await client.withdraws.listCoinAddresses();
  if (!addresses.length) {
    console.log('  등록된 출금 주소가 없습니다.');
    console.log('  업비트 웹에서 출금 허용 주소를 먼저 등록해주세요.');
    return;
  }
  console.log(`  ${'통화'.padEnd(8)} ${'네트워크'.padEnd(8)} ${'거래소'.padEnd(12)} 주소`);
  console.log(`  ${'-'.repeat(60)}`);
  for (const addr of addresses.slice(0, 10)) {
    console.log(
      `  ${addr.currency.padEnd(8)} ${addr.net_type.padEnd(8)} ${(addr.exchange_name || '-').padEnd(12)} ${
        addr.withdraw_address
      }`,
    );
  }
}

async function checkWalletStatus(client: Upbit): Promise<void> {
  _divider('2. 입출금 서비스 상태');
  const wallets = await client.walletStatus.list();
  const targets = new Set(['BTC', 'ETH', 'USDT']);
  const filtered = wallets.filter((w) => targets.has(w.currency));
  console.log(`  전체 지갑 수: ${wallets.length}`);
  console.log(`\n  ${'통화'.padEnd(8)} ${'네트워크'.padEnd(10)} ${'상태'.padEnd(12)} 블록 상태`);
  console.log(`  ${'-'.repeat(48)}`);
  for (const w of filtered) {
    console.log(
      `  ${w.currency.padEnd(8)} ${w.net_type.padEnd(10)} ${w.wallet_state.padEnd(12)} ${
        w.block_state ?? ''
      }`,
    );
  }
}

async function checkWithdrawalChance(client: Upbit, currency = 'BTC', netType = 'BTC'): Promise<void> {
  _divider(`3. ${currency} 출금 가능 정보`);
  const chance = await client.withdraws.retrieveChance({ currency, net_type: netType });
  console.log(`  보유 수량:     ${chance.account.balance}`);
  console.log(`  출금 수수료:   ${chance.currency.withdraw_fee}`);
  console.log(`  최소 출금금액: ${chance.withdraw_limit.minimum}`);
  console.log(
    `  1일 잔여한도:  ${chance.withdraw_limit.remaining_daily_fiat} ${chance.withdraw_limit.fiat_currency}`,
  );
}

async function listWithdrawals(client: Upbit): Promise<void> {
  _divider('4. 출금 내역 조회');
  const withdrawalsPage = await client.withdraws.list({ limit: 5 });
  const withdrawals = withdrawalsPage.getPaginatedItems();
  if (!withdrawals.length) {
    console.log('  출금 내역이 없습니다.');
    return;
  }
  console.log(`  ${'UUID'.padStart(10)} ${'통화'.padEnd(6)} ${'금액'.padStart(14)} ${'상태'.padEnd(12)}`);
  console.log(`  ${'-'.repeat(50)}`);
  for (const w of withdrawals) {
    console.log(
      `  ${(w.uuid.slice(0, 8) + '...').padStart(10)} ${w.currency.padEnd(6)} ${w.amount.padStart(
        14,
      )} ${w.state.padEnd(12)}`,
    );
  }
}

async function retrieveWithdrawal(client: Upbit): Promise<void> {
  _divider('5. 개별 출금 조회');
  try {
    const withdrawal = await client.withdraws.retrieve();
    console.log(`  UUID:   ${withdrawal.uuid}`);
    console.log(`  통화:   ${withdrawal.currency}`);
    console.log(`  금액:   ${withdrawal.amount}`);
    console.log(`  상태:   ${withdrawal.state}`);
    if (withdrawal.txid) console.log(`  TxID:   ${withdrawal.txid}`);
  } catch (e) {
    console.log(`  출금 조회 실패 (출금 내역이 없을 수 있음): ${e}`);
  }
}

async function withdrawCoin(
  client: Upbit,
  currency: string = 'USDT',
  netType: string = 'TRX',
  amount: string = '13.241',
  address: string = '<your_withdrawal_address>',
): Promise<void> {
  _divider('6. 디지털 자산 출금');
  console.log(`  통화:     ${currency}`);
  console.log(`  네트워크: ${netType}`);
  console.log(`  금액:     ${amount}`);
  console.log(`  주소:     ${address}`);

  if (DRY_RUN) {
    console.log('\n  [건너뜀] Dry run 모드이므로 실제 출금을 생략합니다.');
    return;
  }
  if (address.startsWith('<')) {
    console.log('\n  [건너뜀] 출금 주소가 설정되지 않았습니다.');
    console.log('  코드에서 address 값을 실제 출금 주소로 변경한 뒤 실행하세요.');
    return;
  }
  const result = await client.withdraws.createWithdrawal({
    currency,
    net_type: netType,
    amount,
    address,
    transaction_type: 'default',
  });
  console.log(`\n  출금 UUID: ${result.uuid}`);
  console.log(`  상태:      ${result.state}`);
}

async function withdrawKrw(client: Upbit, amount: string = '10000'): Promise<void> {
  _divider('7. 원화(KRW) 출금');
  console.log(`  출금 금액: ${fmtKrw(parseFloat(amount))} KRW`);

  if (DRY_RUN) {
    console.log('\n  [건너뜀] Dry run 모드이므로 실제 출금을 생략합니다.');
    return;
  }

  const result = await client.withdraws.createKrwWithdrawal({
    amount,
    two_factor_type: 'kakao',
  });
  console.log(`\n  출금 UUID: ${result.uuid}`);
  console.log(`  상태:      ${result.state}`);
}

async function main(): Promise<void> {
  const client = new Upbit();
  await listWithdrawalAddresses(client);
  await checkWalletStatus(client);
  await checkWithdrawalChance(client);
  await listWithdrawals(client);
  await retrieveWithdrawal(client);
  await withdrawCoin(client);
  await withdrawKrw(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  출금 관리 시나리오 완료');
  console.log('='.repeat(60));
  console.log('\n  ※ 이 예제는 교육 목적으로 작성되었습니다.');
  console.log('    실제 투자에 사용할 경우 발생하는 손실에 대해 책임지지 않습니다.');
}

main().catch(console.error);
