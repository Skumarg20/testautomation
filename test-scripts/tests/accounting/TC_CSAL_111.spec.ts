// TC_CSAL_111: Sale return cannot be adjusted for more than its open balance (MBC-17560)   (P1)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used the shared QA_Party1 (older bills mixed in) and
// opened the adjustment while saving the return, which the reviewer says does not happen (remark, FE_OS sheet).
// Test data the script makes itself (lib/outstandingSteps + outstandingMoreSteps, live-verified FE_OS_004/006/020):
//  - a NEW Bill-By-Bill debtor per run (QA_Party_CSAL_111_<time>),
//  - sale bill ₹1,000 (QA_Item_Exempt 20 x 50) with Mode Of Payment cash 300 -> balance 700,
//  - manual sale return ₹400 (QA_Item_Exempt 8 x 50) with 100 paid in its Mode Of Payment -> open balance 300.
// Expected values derived from that data: the most the return can adjust is 400 - 100 = 300; after it the return is
// 0.00 and the bill 700 - 300 = 400.00.
// Data notes: company QA GST Billing General. The return is adjusted the reviewer's way: open the saved return (list >
// pencil) and save it with Tab -> Bill Adjustment -> 'Agst Ref' (outstandingMoreSteps.openAdjustment).
// Settings: Mode of Payment required in Sale = Yes (put back by the fixture after the test).
// Destructive: saves a sale bill and a sale return and adjusts them, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const BILL = 1000;
const BILL_CASH = 300;
const RET = 400;
const RET_CASH = 100;
const OPEN = RET - RET_CASH;   // 300

/** Manual sale return of `amount` for `party` with `cash` paid in its Mode Of Payment (as os.saleReturn + the MOP cash). */
async function saleReturnPaid(app: App, party: string, amount: number, cash: number): Promise<string> {
  await os.home(app);
  await app.openScreen('sale_return', { note: 'Sale > Return > + (new Credit Note)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await os.pickParty(app, party);
  await app.waitText('Returns of Bills');
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, note: 'Close Bill Details: manual return' });
  await app.sleep(3);
  await os.itemLine(app, amount);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'crNo', { note: 'Cr. Note No.' });
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 3 && !(await app.page.locator('ngb-modal-window:visible').count()); i++) {
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  if (/Allow Without Bill No/.test(await om.windowsText(app))) {
    await app.click('#btnYes', { insideModal: true, note: 'Allow Without Bill No.? Yes' });
    await app.sleep(2.5);
  }
  await om.mopOpen(app);
  await om.mopCash(app, cash);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: `Mode Of Payment on the return: ${cash} paid` });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), 'the sale return is saved').toMatch(/Sale Return Credit Note Saved Successfully/i);
  await os.home(app);
  return no;
}

test('Sale return cannot be adjusted for more than its open balance (MBC-17560) → bill 1,000 (MOP 300, balance 700) → return 400 (MOP 100, open 300) → adjust 400 refused (max 300) → adjust 300 → return 0.00, bill 400.00, no negative balance',
  { tag: ['@TC_CSAL_111', '@p1', '@accounting', '@sale-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_111', createsData: true });
  const party = os.freshName('QA_Party_CSAL_111');
  let bill = '';
  let crNo = '';

  await test.step('Precondition: sale bill of 1000 with MOP 300 (balance 700); sale return of 400 with 100 paid in its MOP (open balance 300)', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
    bill = await om.saleBillCash(app, party, BILL, BILL_CASH, { create: true });
    crNo = await saleReturnPaid(app, party, RET, RET_CASH);
    const r = await os.outstanding(app, party, 'TC_CSAL_111_before');
    expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'bill balance 700').toBe(BILL - BILL_CASH);
  });

  await test.step('1. Open the sale return (Sale > Return > Edit) and go to its bill adjustment', async () => {
    const rows = await om.openAdjustment(app, 'return', crNo);
    const row = rows.find((r) => r.ref === bill);
    expect(row, 'the bill is offered').toBeTruthy();
    expect(row!.balance, 'the bill shows balance 700').toBe(BILL - BILL_CASH);
  });

  await test.step('2. Select the 1000 bill and type adjustment 400', async () => {
    await os.adjTick(app, bill);
    app.vars.said = await os.adjType(app, bill, RET);
  });

  await test.step('3. Read the message; change the adjustment to 300 and save', async () => {
    const row = (await os.adjRows(app)).find((r) => r.ref === bill)!;
    const foot = await os.adjFooter(app);
    await app.note(`After typing 400: message '${app.vars.said}', row ${JSON.stringify(row)}, footer ${foot.text}`);
    expect(row.adjusted, `the adjustment cannot exceed ${OPEN} (the return's open balance)`).toBeLessThanOrEqual(OPEN);
    expect(foot.adjusted, `the adjusted total cannot exceed ${OPEN}`).toBeLessThanOrEqual(OPEN);
    await os.adjType(app, bill, OPEN);
    expect((await os.adjRows(app)).find((r) => r.ref === bill)!.adjusted, `adjustment ${OPEN}`).toBe(OPEN);
    await os.adjSave(app, 'No');
    await os.home(app);
  });

  await test.step('4. Re-open the return and the bill and read their balances', async () => {
    const r = await os.outstanding(app, party, 'TC_CSAL_111_after', { showAll: true });
    const b = r.rows.find((x) => x.BillNo === bill);
    expect(b?.Outstanding, 'bill balance 400.00').toBe(BILL - BILL_CASH - OPEN);
    const ret = r.rows.find((x) => x.BillNo === crNo);
    expect(ret ? ret.Outstanding : 0, 'return balance 0.00').toBe(0);
    app.vars.rows = JSON.stringify(r.rows);
  });

  await test.step('5. Check Report > Outstanding for QA_Party1', async () => {
    const rows = JSON.parse(String(app.vars.rows)) as os.OsRow[];
    expect(rows.filter((x) => x.Outstanding < 0), 'no negative balance (no -200) appears anywhere').toEqual([]);
  });

  await os.home(app);
});
