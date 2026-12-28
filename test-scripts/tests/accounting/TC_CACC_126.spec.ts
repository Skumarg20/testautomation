// TC_CACC_126: Consecutive receipts get consecutive voucher numbers, never the same number (MB-27081)   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it used the shared party
// QA_Pg_12). Receipt steps from lib/outstandingSteps.ts (receiptTo / adjSave, seen live); the numbers are read from the
// Receipt Voucher List by the header text 'Voucher No' (its column id is not known).
// Company: QA Billing General (the sheet's and the YAML's company).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_CACC_126_<time>, made from an unsaved
// sale bill) for QA_Party_Debtor. Each receipt opens Bill Adjustment (Bill By Bill) with no bill to tick: F10 and
// 'transfered into Advance' Yes keep it as an advance (the flow FE_OS_010 passed live).
// The sheet saves the three receipts one after another in the same form; here each is opened afresh (Receipt > Create),
// the same "consecutive saves" the bug MB-27081 is about.
// Destructive: creates a party and three receipts (10, 11, 12); the receipts are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

/** Receipt > Create: Cash, the party, `amount`, (Bill Adjustment -> advance), narration, F10. */
async function receiptOf(app: App, party: string, amount: number, narration: string): Promise<void> {
  await os.receiptTo(app, party, amount);          // ends with the Bill Adjustment window open
  await os.adjSave(app, 'Yes');
  await app.fill('#remark', narration, { optional: true, note: `Narration '${narration}'` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), `receipt ${amount} is saved`).toMatch(/Receipt Voucher Saved Successfully/i);
  await os.home(app);
}

/** Receipt Voucher List: Voucher No. of the party's receipts, by amount (the column is found by its header text). */
async function voucherNos(app: App, party: string): Promise<Record<string, string>> {
  await os.home(app);
  await app.openScreen('receipt', { note: 'Accounting Trans. > Receipt' });
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  await app.click('#txtToday', { optional: true, note: 'Today' });
  await app.sleep(3);
  const got = await app.page.evaluate((p) => {
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')];
    const id = (re: RegExp) => head.find((h) => re.test(((h as HTMLElement).innerText || '').trim()))?.getAttribute('col-id') || '';
    const vno = id(/^(voucher|vch)\.?\s*no/i);
    const out: Record<string, string> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      const cells = [...r.querySelectorAll('[col-id]')] as HTMLElement[];
      if (!cells.some((c) => c.getAttribute('col-id') === 'tmp_ledgername' && c.innerText.trim() === p)) return;
      const amt = cells.find((c) => c.getAttribute('col-id') === 'tmp_amount')?.innerText.trim() || '';
      const no = cells.find((c) => c.getAttribute('col-id') === vno)?.innerText.trim() || '';
      out[String(parseFloat(amt.replace(/[^\d.]/g, '')))] = no;
    });
    return out;
  }, party);
  await app.note(`Voucher No. of ${party}'s receipts (by amount): ${JSON.stringify(got)}`);
  await app.screenshot('TC_CACC_126_list');
  return got;
}

const serial = (no: string) => parseInt((String(no).match(/(\d+)\D*$/) || ['', 'NaN'])[1], 10);

test('Consecutive receipts get consecutive voucher numbers, never the same number (MB-27081)',
  { tag: ['@TC_CACC_126', '@p1', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_126', createsData: true });
  const party = os.freshName('QA_Party_CACC_126');

  await test.step('1. Log in and open the company QA Billing General', async () => {
    // the debtor is made from the Select Party window of a new sale bill: QA Billing General's baseline is
    // 'Ask Party in Retail Billing = Don't Ask' (Alt+N opened on Cash Account, pool6 24-Dec); put back by the fixture
    await app.useCompany('QA Billing General', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
    await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
    await om.newParty(app, party);
  });

  await test.step(`2-3. Open Accounting Trans. > Receipt > Create; Receipt Mode Cash, Account ${party}, Amount 10, Narration 'QA rcpt 1'; F10 / End`, async () => {
    await receiptOf(app, party, 10, 'QA rcpt 1');
  });

  await test.step("4. In the new empty receipt: Amount 11, Narration 'QA rcpt 2'; F10 / End", async () => {
    await receiptOf(app, party, 11, 'QA rcpt 2');
  });

  await test.step("5. Then Amount 12, Narration 'QA rcpt 3'; F10 / End", async () => {
    await receiptOf(app, party, 12, 'QA rcpt 3');
  });

  await test.step('6. Open the Receipt Voucher List for today and read the Voucher No. of the three receipts', async () => {
    const nos = await voucherNos(app, party);
    const [a, b, c] = ['10', '11', '12'].map((k) => nos[k]);
    for (const [k, v] of [['10', a], ['11', b], ['12', c]]) expect(v, `the receipt of ${k} has its own auto Voucher No.`).toBeTruthy();
    expect(new Set([a, b, c]).size, 'no two receipts share a voucher number').toBe(3);
    const n = serial(a);
    expect(serial(b), 'the second receipt is n+1').toBe(n + 1);
    expect(serial(c), 'the third receipt is n+2').toBe(n + 2);
  });

  await test.step('(clean-up) Delete the three test receipts', async () => {
    for (let i = 0; i < 3; i++) await os.deleteReceipt(app, party);
  });

  await os.home(app);
});
