// TC_CACC_208: Back-dated voucher changes the opening of later periods in ledger and Trial Balance   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW expense ledger QA_Exp_BankCharges_CACC_208_<time> (Indirect Expenses), so its
// balance before is 0 and every figure after is the payment's 500; one double-entry payment dated today - 10:
// Dr the expense 500 / Cr Cash Account 500. Expected values derived from that voucher: opening (yesterday..today) = 0 + 500
// Dr; Trial Balance debit of the ledger = 500; the payment row only in a range that includes today - 10.
// Data notes: company QA GST Billing General (os.COMPANY). Control Room 'Is double entry required' (the sheet's "Double
// Entry Required", field 4071) = Yes via ensureSetting, put back by the fixture. Ledger creation and voucher grid steps as
// accounting/TC_CACC_215; ledger report as accounting/TC_ACC_002 (Ledger Master list, double-click the name ->
// /report/ledger); Date Filter window #fromDateFilter / #toDateFilter / #btn-Ok (e2e_specs/gst-report-export.md);
// Trial Balance row read by rs.trialBalanceGroup (tb-group, Expand All).
// QUESTION: the Single / Double radio of Payment and its Date box in double mode are not recorded (label 'Double Entry'
// clicked; box input[id^="txtEntryDate"]); a back date may need the user's back-date right.
// QUESTION: how the ledger report shows the Opening Balance line (a row whose text says 'Opening') is not recorded.
// Destructive: creates a ledger and a payment; the payment is deleted at the end (sheet: "delete the QA_ payment").
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const CASH = 'Cash Account';
const VNO = '[formcontrolname="voucherNo"]';

async function createLedger(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create ledger' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', 'Indirect');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Indirect Expenses"]', { note: 'Group Indirect Expenses' });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Indirect Expenses');
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Ledger report of `name` for From..To (Alt+D Date Filter): every row as {col-id: text}. */
async function ledgerRows(app: App, name: string, from: string, to: string, shot: string): Promise<Record<string, string>[]> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${name}"])[1]`, { note: `Ledger report of ${name}` });
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 }).catch(() => undefined);
  await app.sleep(4);
  await app.press('Alt+d', { note: 'Alt+D Date Filter' });
  await app.waitText('Date Filter');
  await app.press('Control+a', { target: 'input#fromDateFilter' });
  await app.fill('input#fromDateFilter', from, { insideModal: true, fixedDate: true, note: `From ${from}` });
  await app.press('Control+a', { target: 'input#toDateFilter' });
  await app.fill('input#toDateFilter', to, { insideModal: true, fixedDate: true, note: `To ${to}` });
  await app.click('#btn-Ok', { insideModal: true, note: 'Date Filter: Ok' });
  await app.sleep(4);
  const rows = (await app.page.evaluate(() => {
    const out: Record<string, string>[] = [];
    document.querySelectorAll('[role=row]').forEach((r) => {
      if (r.closest('.ag-header') || r.closest('ngb-modal-window') || !((r as HTMLElement).innerText || '').trim()) return;
      const o: Record<string, string> = {};
      r.querySelectorAll('[col-id]').forEach((c) => { o[c.getAttribute('col-id')!] = ((c as HTMLElement).innerText || '').trim(); });
      out.push(o);
    });
    return out;
  })) as Record<string, string>[];
  await app.screenshot(shot);
  await app.note(`Ledger ${name} ${from}..${to}: ${JSON.stringify(rows).slice(0, 1500)}`);
  return rows;
}

/** The Opening Balance of the shown ledger rows, signed (Dr +, Cr -); 0 when no opening line is shown. */
function opening(rows: Record<string, string>[]): number {
  const r = rows.find((x) => Object.values(x).some((v) => /opening/i.test(v)));
  if (!r) return 0;
  const vals = Object.entries(r).filter(([k, v]) => !/date/i.test(k) && /\d/.test(v) && !/opening/i.test(v)).map(([, v]) => v);
  const v = vals.find((x) => /dr|cr/i.test(x)) ?? vals[0] ?? '';
  return os.num(v) * (/cr/i.test(v) ? -1 : 1);
}

const hasVoucher = (rows: Record<string, string>[], vno: string) => rows.some((x) => Object.values(x).some((v) => v === vno));

test('Back-dated voucher changes the opening of later periods in ledger and Trial Balance',
  { tag: ['@TC_CACC_208', '@p2', '@reports', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_208', createsData: true });
  const exp = os.freshName('QA_Exp_BankCharges_CACC_208');
  const back = rs.daysAgo(10);
  const yesterday = rs.daysAgo(1);
  const today = rs.daysAgo(0);
  let before = 0;
  let vno = '';
  let saved = false;

  try {
    await test.step("Precondition: 'Double Entry Required' = Yes; expense ledger QA_Exp_BankCharges and Cash exist; note the expense ledger balance and its Trial Balance figure as on today", async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Is double entry required = Yes');
      await createLedger(app, exp);
      before = opening(await ledgerRows(app, exp, yesterday, today, 'TC_CACC_208_before'));
      const tb = await rs.trialBalanceGroup(app, exp);
      await app.note(`Before: opening (yesterday..today) ${before}; Trial Balance Debit '${tb.debit}' Credit '${tb.credit}'`);
      if (!app.failed) expect(os.num(tb.debit) - os.num(tb.credit), 'the new ledger starts at 0 in the Trial Balance').toBe(0);
    });

    await test.step('1. Open Accounting Trans. > Payment > Create.', async () => {
      await os.home(app);
      await app.openScreen('payment');
      await app.waitText('Payment Voucher');
      await app.press('F2', { ifText: 'Payment Voucher List', note: 'Create/F2' });
      await app.sleep(2);
    });

    await test.step('2. Switch the Single / Double radio to Double so the Date field is shown; set Date = today minus 10 days.', async () => {
      await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close an account list that opened by itself' });
      await app.click('xpath=(//label[contains(normalize-space(.),"Double")] | //input[@type="radio"][following-sibling::*[1][contains(normalize-space(.),"Double")]])[1]', { note: 'Double entry radio' });
      await app.sleep(2);
      await app.click('input[id^="txtEntryDate"]', { note: 'Date' });
      await app.press('Control+a', { target: 'input[id^="txtEntryDate"]' });
      await app.fill('input[id^="txtEntryDate"]', back, { fixedDate: true, note: `Date ${back} (today - 10)` });
      await app.assertValue('input[id^="txtEntryDate"]', back);
      vno = (await app.page.locator(`${VNO} >> visible=true`).first().inputValue().catch(() => '')).trim();
      await app.note(`Voucher No. in the header: ${vno || '(not read)'}`);
    });

    await test.step('3. Line 1: Dr QA_Exp_BankCharges, Amount 500, Enter. Line 2: Cr Cash 500.', async () => {
      await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
      await app.sleep(1.5);
      await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 1 Dr: open the account list' });
      await pickLedger(app, exp);
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Dr of line 1' });
      await app.press('Control+a', { target: '#txt-drAmount-0' });
      await app.fill('#txt-drAmount-0', 500, { insideModal: true, note: 'Amount 500' });
      await app.press('Enter', { target: '#txt-drAmount-0' });
      await app.sleep(1.5);
      await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2 (Cr)' });
      await pickLedger(app, CASH);
      await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(translate(normalize-space(.),",",""),"500.00")]', { note: `Cr ${CASH} 500.00` });
    });

    await test.step('4. Press F10 / End to Save; note the voucher number.', async () => {
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'F10 / End Save' });
      await app.waitText('Successfully');
      saved = true;
      await app.note(`Save: ${await toasts()} (voucher ${vno})`);
      await app.click('role=button:Close', { optional: true, insideModal: true });
      await os.home(app);
      expect(vno, 'the voucher number was noted').toBeTruthy();
    });

    let period: Record<string, string>[] = [];
    await test.step('5-6. Open Report > Combined Report > Accounts Report > Ledger and search QA_Exp_BankCharges; set the range From = yesterday, To = today (Alt+D Date Filter) and open the report.', async () => {
      period = await ledgerRows(app, exp, yesterday, today, 'TC_CACC_208_after');
    });

    await test.step('7. Look at the Opening Balance line.', async () => {
      expect(opening(period), 'Opening Balance (yesterday..today) is 500 higher than before (Dr)').toBe(before + 500);
      expect(hasVoucher(period, vno), 'the back-dated payment is inside the opening, not in the period rows').toBe(false);
      const wide = await ledgerRows(app, exp, back, today, 'TC_CACC_208_wide');
      expect(hasVoucher(wide, vno), 'the payment row shows when the range includes its date (today - 10)').toBe(true);
    });

    await test.step('8. Open Report > Combined Report > Accounts Report tab > Trial Balance as on today and look at the expense ledger / its group.', async () => {
      const tb = await rs.trialBalanceGroup(app, exp);
      expect(os.num(tb.debit), 'Trial Balance as on today includes the 500 in the expense\'s debit balance').toBe(500);
    });
  } finally {
    await app.cleanup(async () => {
      if (!saved) return;
      // clean-up: Payment list for today - 10 .. today -> the voucher of the expense -> Del -> Yes (all optional)
      await os.home(app);
      await app.openScreen('payment');
      await app.sleep(3);
      await app.press('Alt+d', { optional: true, note: 'Date Filter' });
      await app.sleep(1.5);
      await app.fill('input#fromDateFilter', back, { optional: true, insideModal: true, fixedDate: true });
      await app.fill('input#toDateFilter', today, { optional: true, insideModal: true, fixedDate: true });
      await app.click('#btn-Ok', { optional: true, insideModal: true });
      await app.sleep(3);
      await app.click(`xpath=(//div[@role="row"][contains(.,"${exp}")])[1]//div[@col-id][1]`, { optional: true, note: `Payment of ${exp}` });
      await app.press('Enter', { optional: true, note: 'Open the voucher' });
      await app.sleep(4);
      await app.click('role=button:Del Delete', { optional: true, note: 'Delete' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(3);
      await os.home(app);
    });
  }
});
