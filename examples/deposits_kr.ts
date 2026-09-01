/**
 * 입금 관리 시나리오.
 *
 * 업비트 Exchange API를 사용하여 입금 관리 기능을 확인하는 예제입니다.
 *   - 입금 주소 목록 조회 / 조회 / 생성
 *   - 입금 가능 정보 조회
 *   - 입금 내역 조회 (목록/개별)
 *   - 트래블룰 지원 거래소 목록 조회
 *   - 트래블룰 검증 (입금 UUID 기준)
 *
 * Dry run (기본):
 *     입금 관련 정보 조회만 수행합니다.
 *     동작 확인용으로 바로 실행할 수 있습니다.
 *
 * 실제 실행 (DRY_RUN=false):
 *     입금 주소 생성 및 트래블룰 검증을 실행합니다.
 *     (트래블룰 검증은 실제 입금 UUID와 거래소 UUID가 필요합니다.)
 *
 * 실행:
 *     # Dry run (기본) — 조회만
 *     UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples_kr/deposits.ts
 *
 *     # 실제 실행 — 입금 주소 생성 및 트래블룰 검증 포함
 *     DRY_RUN=false UPBIT_ACCESS_KEY=<key> UPBIT_SECRET_KEY=<secret> npx tsx examples_kr/deposits.ts
 */

import Upbit from '@upbit-official/upbit-sdk';

const DRY_RUN = process.env['DRY_RUN']?.toLowerCase() !== 'false';

function _divider(title: string): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('='.repeat(60));
}

async function listDepositAddresses(client: Upbit): Promise<void> {
  _divider('1. 입금 주소 목록 조회');
  const addresses = await client.deposits.listCoinAddresses();
  if (!addresses.length) {
    console.log('  등록된 입금 주소가 없습니다.');
    return;
  }
  console.log(`  ${'통화'.padEnd(8)} ${'네트워크'.padEnd(8)} 주소`);
  console.log(`  ${'-'.repeat(50)}`);
  for (const addr of addresses.slice(0, 10)) {
    console.log(
      `  ${addr.currency.padEnd(8)} ${(addr.net_type ?? '').padEnd(8)} ${addr.deposit_address || '(미생성)'}`,
    );
  }
}

async function retrieveDepositAddress(client: Upbit, currency = 'BTC', netType = 'BTC'): Promise<void> {
  _divider(`2. ${currency} 입금 주소 조회`);
  try {
    const address = await client.deposits.retrieveCoinAddress({ currency, net_type: netType });
    if (address.deposit_address) {
      console.log(`  통화:     ${address.currency}`);
      console.log(`  네트워크: ${address.net_type}`);
      console.log(`  주소:     ${address.deposit_address}`);
      if (address.secondary_address) console.log(`  2차 주소: ${address.secondary_address}`);
    } else {
      console.log(`  ${currency} 입금 주소가 아직 생성되지 않았습니다.`);
    }
  } catch (e) {
    console.log(`  입금 주소 조회 실패: ${e}`);
  }
}

async function createDepositAddress(client: Upbit, currency = 'USDT', netType = 'TRX'): Promise<void> {
  _divider(`3. ${currency}(${netType}) 입금 주소 생성`);
  if (DRY_RUN) {
    console.log('  [건너뜀] Dry run 모드이므로 실제 주소 생성을 생략합니다.');
    console.log(`  생성 대상: ${currency} (${netType})`);
    return;
  }
  try {
    const result = await client.deposits.createCoinAddress({ currency, net_type: netType });

    if ('deposit_address' in result) {
      // 주소가 즉시 반환된 경우
      console.log(`  통화:     ${result.currency}`);
      console.log(`  네트워크: ${result.net_type}`);
      console.log(`  주소:     ${result.deposit_address}`);
      if (result.secondary_address) console.log(`  2차 주소: ${result.secondary_address}`);
    } else {
      // 주소 생성이 비동기로 요청된 경우 (GenerateCoinAddressResponse)
      console.log(`  생성 요청 상태: ${result.success}`);
      console.log(`  메시지:         ${result.message}`);
    }
  } catch (e) {
    console.log(`  입금 주소 생성 실패: ${e}`);
  }
}

async function retrieveDepositChance(client: Upbit, currency = 'BTC', netType = 'BTC'): Promise<void> {
  _divider(`4. ${currency} 입금 가능 정보`);
  const chance = await client.deposits.retrieveChance({ currency, net_type: netType });
  console.log(`  입금 가능:      ${chance.is_deposit_possible ? '예' : '아니오'}`);
  console.log(`  최소 입금금액:  ${chance.minimum_deposit_amount}`);
  console.log(`  필요 확인 수:   ${chance.minimum_deposit_confirmations}`);
  if (!chance.is_deposit_possible) console.log(`  불가 사유:      ${chance.deposit_impossible_reason}`);
}

async function listDeposits(client: Upbit): Promise<void> {
  _divider('5. 입금 내역 조회');
  const depositsPage = await client.deposits.list({ limit: 5 });
  const deposits = depositsPage.getPaginatedItems();
  if (!deposits.length) {
    console.log('  입금 내역이 없습니다.');
    return;
  }
  console.log(`  ${'UUID'.padStart(10)} ${'통화'.padEnd(6)} ${'금액'.padStart(14)} ${'상태'.padEnd(24)}`);
  console.log(`  ${'-'.repeat(60)}`);
  for (const d of deposits) {
    console.log(
      `  ${(d.uuid.slice(0, 8) + '...').padStart(10)} ${d.currency.padEnd(6)} ${d.amount.padStart(
        14,
      )} ${d.state.padEnd(24)}`,
    );
  }
}

async function retrieveDeposit(client: Upbit): Promise<void> {
  _divider('6. 개별 입금 조회');
  try {
    const deposit = await client.deposits.retrieve();
    console.log(`  UUID:   ${deposit.uuid}`);
    console.log(`  통화:   ${deposit.currency}`);
    console.log(`  금액:   ${deposit.amount}`);
    console.log(`  상태:   ${deposit.state}`);
    if (deposit.txid) console.log(`  TxID:   ${deposit.txid}`);
    const same = await client.deposits.retrieve({ uuid: deposit.uuid });
    console.log(`  UUID 재조회 상태: ${same.state}`);
    if (deposit.txid) {
      const sameByTxid = await client.deposits.retrieve({ txid: deposit.txid, currency: deposit.currency });
      console.log(`  TxID 재조회 상태: ${sameByTxid.state}`);
    }
  } catch (e) {
    console.log(`  입금 조회 실패: ${e}`);
  }
}

async function listTravelRuleVasps(client: Upbit): Promise<void> {
  _divider('7. 트래블룰 지원 거래소 목록');
  const vasps = await client.travelRule.listVasps();
  console.log(`  지원 거래소 수: ${vasps.length}\n`);
  console.log(`  ${'거래소명'.padEnd(20)} UUID`);
  console.log(`  ${'-'.repeat(50)}`);
  for (const v of vasps.slice(0, 10)) console.log(`  ${v.vasp_name.padEnd(20)} ${v.vasp_uuid}`);
  if (vasps.length > 10) console.log(`  ... 외 ${vasps.length - 10}개`);
}

async function verifyTravelRule(
  client: Upbit,
  depositUuid: string = '<your_deposit_uuid>',
  vaspUuid: string = '<deposit_vasp_uuid>',
): Promise<void> {
  _divider('8. 트래블룰 검증');

  console.log(`  Deposit UUID: ${depositUuid}`);
  console.log(`  거래소 UUID:   ${vaspUuid}`);

  if (DRY_RUN) {
    console.log('\n  [건너뜀] Dry run 모드이므로 트래블룰 검증을 생략합니다.');
    return;
  }

  if (depositUuid.startsWith('<')) {
    console.log('\n  [건너뜀] 입금 UUID가 설정되지 않았습니다.');
    console.log('  코드에서 depositUuid 값을 실제 입금 UUID로 변경한 뒤 실행하세요.');
    return;
  }

  if (vaspUuid.startsWith('<')) {
    console.log('\n  [건너뜀] 거래소 UUID가 설정되지 않았습니다.');
    console.log('  코드에서 vaspUuid 값을 실제 거래소 UUID로 변경한 뒤 실행하세요.');
    return;
  }

  try {
    const result = await client.travelRule.verifyDepositByUuid({
      deposit_uuid: depositUuid,
      vasp_uuid: vaspUuid,
    });
    console.log(`  입금 UUID:    ${result.deposit_uuid}`);
    console.log(`  입금 상태:    ${result.deposit_state}`);
    console.log(`  검증 결과:    ${result.verification_result}`);
  } catch (e) {
    console.log(`  트래블룰 검증 실패: ${e}`);
  }
}

async function main(): Promise<void> {
  const client = new Upbit();
  await listDepositAddresses(client);
  await retrieveDepositAddress(client);
  await createDepositAddress(client);
  await retrieveDepositChance(client);
  await listDeposits(client);
  await retrieveDeposit(client);
  await listTravelRuleVasps(client);
  await verifyTravelRule(client);

  console.log(`\n${'='.repeat(60)}`);
  console.log('  입금 관리 시나리오 완료');
  console.log('='.repeat(60));
  console.log('\n  ※ 이 예제는 교육 목적으로 작성되었습니다.');
  console.log('    실제 투자에 사용할 경우 발생하는 손실에 대해 책임지지 않습니다.');
}

main().catch(console.error);
