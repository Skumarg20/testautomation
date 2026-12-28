// TC_CACC_258: Voucher with a cleared cheque cannot be deleted from the voucher screen
// Source: reviewer sheet D:\Merged_Test_Cases.xlsx (S.No 114, Teena: Status Pass) - its preconditions, steps and expected
// results are the test.steps below. KB: voucher-flow.md 7 Delete (AlertMsg.AlrReconcil + Clearingdatestring).
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, banking, delete, negative
// Company: QA GST Billing General (os.COMPANY; the sheet: "QA Billing General (any QA trade company works)").
// Test data: QA_Bank_A (Bank Accounts) and QA_Supplier_Reg come from lib/qa_data.json (created when missing, ensureQaData);
//   each run makes its own payment QA_Supplier_Reg 1,000 from QA_Bank_A by cheque <run number> (6 digits) and clears it
//   in Banking > Bank Reconciliation with today's date. The supplier's Bill Adjustment takes it as Advance.
// Live 25-Dec-2026 (probe, app 4.3.617.b): bank Payment Mode = autocomplete input[id^=drpPaymentModeAutocomplete] (type the
//   bank, Enter); then the columns Inst. Type (select #drp-instype-0, Cheque) and Inst. No (#txt-insno-0); a cheque number
//   asks 'Do you want to create cheque book ?' (No); Amount #txt-drAmount-0, Short Amount Enter -> Bill Adjustment.
//   Bank Reconciliation (/banking/reconciliation): select#searchItems, #txttoDate + Enter loads the UN-cleared entries;
//   Enter on the empty Clearing Date box #txt-ClearingDateSelectedDate-<row> sets today ('Record Updated Successfully.');
//   a cleared cheque is then listed only under the shortcut 'E Cleared Entry'. Opening the payment (Enter on its list row)
//   shows 'Modify Payment Voucher' with F3 Modify / Del Delete; Del on the cleared one gives the toast
//   'Voucher Already Reconcile Of Date <dd-mm-yyyy>' and no confirmation (an uncleared one asks 'Are you sure ...').
// Clean-up: the clearing date is removed (Cleared Entry view: empty the box, Delete key -> 'Record Updated Successfully.')
//   and the payment is deleted (Del, Yes -> 'Voucher Record Deleted Successfully.').
// Banking safety: QA test bank ledger only (no real bank or account); no payment gateway / SMS / e-mail is used.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureQaData } from '../../lib/qaData';

const BANK = 'QA_Bank_A';
const SUPPLIER = 'QA_Supplier_Reg';
const AMOUNT = 1000;
const MODE = 'input[id^="drpPaymentModeAutocomplete"] >> visible=true';
const LIST_ROW = (inst: string) => `(//div[@role="row"][.//div[@col-id="tmp_insno" and normalize-space(.)="${inst}"]])[1]`;
const BR_ROW = (inst: string) => `(//div[@role="row"][@row-index][not(ancestor::*[contains(@class,"ag-floating")])][.//div[@col-id="InstrumentNumber" and normalize-space(.)="${inst}"]])[1]`;
const SHORTCUT = (key: string) => `xpath=//li/a[span[normalize-space()="${key}"]]`;

async function until(app: App, ok: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (app.failed) return false;
    if (await ok()) return true;
    await app.page.waitForTimeout(250);
  }
  return ok();
}

/** Text of the open windows ('' when none). */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

/** Accounting Trans. > Payment: the 'Payment Voucher List' (today). */
async function paymentList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
}

/** Precondition: Payment by cheque `inst`: Mode BANK, Account SUPPLIER, Inst. Type Cheque, Inst. No, Amount, Bill
 *  Adjustment as Advance, F10. Returns the save toast. */
async function chequePayment(app: App, inst: string): Promise<string> {
  await paymentList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Payment Voucher');
  await app.sleep(3);
  await app.click(MODE, { note: 'Payment Mode' });
  await app.press('Control+a', { target: MODE });
  for (const ch of BANK) await app.press(ch, { target: MODE, note: `Payment Mode: type ${BANK}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//*[self::li or self::button or self::a or @role="option"][normalize-space()="${BANK}"])[1]`, { optional: true, note: `Pick ${BANK}` });
  await app.press('Enter', { target: MODE, optional: true, unlessText: 'Inst. Type', note: `Payment Mode ${BANK}` });
  await app.sleep(2.5);
  expect(await app.page.locator(MODE).first().inputValue(), `Payment Mode is ${BANK}`).toBe(BANK);
  await app.assertText('Inst. Type', { note: 'bank mode: the Inst. Type / Inst. No columns are shown' });
  // Account (line 1): Space opens the Ledger Master window
  await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', note: 'Account: open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', SUPPLIER, { insideModal: true, note: `Search ${SUPPLIER}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${SUPPLIER}"]`, { insideModal: true, note: `Ledger ${SUPPLIER}` });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible(`xpath=(//div[@row-index="0"][not(ancestor::ngb-modal-window)]//div[@col-id="ledgerLinkID"])[1][contains(normalize-space(.),"${SUPPLIER}")]`, { note: `Account is ${SUPPLIER}` });
  // Inst. Type Cheque, Inst. No
  await app.select('#drp-instype-0', 'Cheque', { note: 'Inst. Type Cheque' });
  // live 25-Dec-2026 (run 1, fail_step_52): choosing Cheque can move the focus on to Inst. No by itself (the select is
  // gone); Enter only while the select is still there
  await app.sleep(1);
  if (!app.failed && !(await app.page.locator('#txt-insno-0').isVisible().catch(() => false))) {
    await app.press('Enter', { target: '#drp-instype-0', optional: true });
  }
  await app.sleep(1.5);
  await app.click('#txt-insno-0', { optional: true });
  await app.press('Control+a', { target: '#txt-insno-0' });
  for (const ch of inst) await app.press(ch, { target: '#txt-insno-0', note: `Inst. No ${inst}` });
  await app.assertValue('#txt-insno-0', inst);
  await app.press('Enter', { target: '#txt-insno-0' });
  await until(app, () => os.seen(app, 'create cheque book'), 4000);
  await app.click('ngb-modal-window #btnNo >> visible=true', { optional: true, insideModal: true, ifText: 'create cheque book', note: 'Create cheque book? No' });
  await app.sleep(1.5);
  // Amount
  if (!app.failed && !(await app.page.locator('#txt-drAmount-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"][not(ancestor::ngb-modal-window)]//div[@col-id="drAmount"])[1]', { note: 'Amount cell' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  for (const ch of String(AMOUNT)) await app.press(ch, { target: '#txt-drAmount-0', note: `Amount ${AMOUNT}` });
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short Amount: Enter' });
  if (await until(app, () => os.seen(app, 'Bill Adjustment'), 6000)) await os.adjSave(app, 'Yes');
  await app.sleep(1);
  const watch = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save the payment' });
  await until(app, async () => /saved/i.test(await watch()), 12000);
  const said = await watch();
  await app.note(`Payment save: ${said || '(no message)'}`);
  await os.home(app);
  return said;
}

/** Banking > Bank Reconciliation, bank BANK, the current month (Enter in To loads the list). */
async function reconciliation(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/banking/reconciliation', { note: 'Banking > Bank Reconciliation' });
  await app.waitText('Bank Reconciliation');
  await app.sleep(3);
  await app.select('select#searchItems', BANK, { note: `Select Bank ${BANK}` });
  await app.sleep(1.5);
  await app.click('#txttoDate', { note: 'Reconciliation Date To' });
  await app.press('Enter', { target: '#txttoDate', note: 'Enter in To: the list loads' });
  await app.sleep(4);
}

/** The shortcut-panel view 'E Cleared Entry' / 'U Un-Cleared Entry'. */
async function reconView(app: App, key: 'E' | 'U'): Promise<void> {
  await app.click(SHORTCUT(key), { note: key === 'E' ? 'E Cleared Entry' : 'U Un-Cleared Entry' });
  await app.sleep(4);
}

/** Clearing Date shown for cheque `inst` in the open reconciliation list ('' when not listed or empty). */
async function clearingOf(app: App, inst: string): Promise<string | null> {
  const row = app.page.locator(`xpath=${BR_ROW(inst)}`);
  if (!(await row.count())) return null;
  const cell = row.locator('xpath=.//div[@col-id="ClearingDateSelectedDate"]').first();
  const box = cell.locator('input');
  return ((await box.count()) ? await box.first().inputValue() : await cell.innerText()).trim();
}

/** Clean-up: remove the clearing date of cheque `inst` (Cleared Entry view; empty the box; Delete key). */
async function unclear(app: App, inst: string): Promise<void> {
  await reconciliation(app);
  await reconView(app, 'E');
  const idx = await app.page.locator(`xpath=${BR_ROW(inst)}`).getAttribute('row-index', { timeout: 8000 }).catch(() => null);
  if (idx === null) { await app.note(`clean-up: cheque ${inst} is not in Cleared Entry`); return; }
  const box = `#txt-ClearingDateSelectedDate-${idx}`;
  const watch = os.watchToasts(app);
  await app.click(`xpath=${BR_ROW(inst)}//div[@col-id="ClearingDateSelectedDate"]`, { note: `Clearing Date of cheque ${inst}` });
  await app.sleep(1);
  await app.press('Control+a', { target: box });
  await app.press('Backspace', { target: box, note: 'Empty the date' });
  await app.press('Delete', { target: box, note: 'Delete: the empty date is saved' });
  await until(app, async () => !!(await watch()), 6000);
  await app.note(`clean-up: clearing date removed: ${(await watch()) || '(no message)'}`);
  await os.home(app);
}

/** Clean-up: Payment list -> open the payment of cheque `inst` -> Del -> Yes. */
async function deletePayment(app: App, inst: string): Promise<void> {
  await paymentList(app);
  if (!(await app.page.locator(`xpath=${LIST_ROW(inst)}`).count())) return;
  await app.click(`xpath=${LIST_ROW(inst)}//div[@col-id="tmp_ledgername"]`, { note: `Payment of cheque ${inst}` });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(4);
  const watch = os.watchToasts(app);
  await app.press('Delete', { note: 'Del Delete' });
  await until(app, async () => !!(await watch()) || /Are you sure/i.test(await windows(app)), 6000);
  await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, ifText: 'Are you sure', note: 'Yes, delete' });
  await until(app, async () => /deleted/i.test(await watch()), 8000);
  await app.note(`clean-up: ${(await watch()) || '(no message)'}`);
  await os.home(app);
}

test('Voucher with a cleared cheque → payment by cheque cleared in Bank Reconciliation → Delete from the voucher screen → refused; voucher and clearing stay', { tag: ['@TC_CACC_258', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_258', createsData: true });
  const inst = String(Date.now()).slice(-6).replace(/^0/, '7');
  const today = os.todayDash();
  let made = false;
  let cleared = false;
  let said = '';
  try {
    await test.step(`Preconditions: ${SUPPLIER} 1,000 paid from ${BANK} by cheque (here ${inst}); its clearing date set and saved in Banking > Bank Reconciliation`, async () => {
      await app.useCompany(os.COMPANY);
      const data = await ensureQaData(app, [BANK, SUPPLIER], (m) => { void app.note(`TEST DATA: ${m}`); });
      expect(Object.keys(data.failed), `test data ${BANK} / ${SUPPLIER} ready`).toEqual([]);
      expect(await chequePayment(app, inst), `payment by cheque ${inst} is saved`).toMatch(/Payment Voucher Saved Successfully/i);
      made = true;
      await reconciliation(app);
      expect(await clearingOf(app, inst), `cheque ${inst} is listed un-cleared`).toBe('');
      const idx = await app.page.locator(`xpath=${BR_ROW(inst)}`).getAttribute('row-index');
      const box = `#txt-ClearingDateSelectedDate-${idx}`;
      const watch = os.watchToasts(app);
      await app.click(`xpath=${BR_ROW(inst)}//div[@col-id="ClearingDateSelectedDate"]`, { note: `Clearing Date of cheque ${inst}` });
      await app.sleep(1);
      await app.press('Enter', { target: box, note: 'Enter on the empty Clearing Date: today' });
      await until(app, async () => !!(await watch()), 8000);
      expect(await watch(), 'the clearing date is saved').toMatch(/Record Updated Successfully/i);
      cleared = true;
      await reconView(app, 'E');
      expect(await clearingOf(app, inst), `cheque ${inst} is cleared on ${today}`).toBe(today);
    });

    await test.step('1. Open Accounting Trans. > Payment (list)', async () => {
      await paymentList(app);
      await app.assertVisible(`xpath=${LIST_ROW(inst)}[.//div[@col-id="tmp_ledgername" and normalize-space(.)="${SUPPLIER}"]]`, { note: `the payment of cheque ${inst} is listed` });
    });

    await test.step('2. Open the QA_ cheque payment (Enter) in detail view', async () => {
      await app.click(`xpath=${LIST_ROW(inst)}//div[@col-id="tmp_ledgername"]`, { note: `Payment of cheque ${inst}` });
      await app.sleep(1);
      await app.press('Enter', { note: 'Enter: detail view' });
      await app.sleep(4);
      await app.assertVisible('role=button:Del Delete', { note: 'the payment is open in detail view (Del Delete)' });
      await app.assertVisible(`xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][contains(normalize-space(.),"${BANK}")][contains(normalize-space(.),"${inst}")]`, { note: `${BANK} line with cheque ${inst}` });
    });

    await test.step('3. Press Del', async () => {
      const watch = os.watchToasts(app);
      await app.press('Delete', { note: 'Del' });
      await until(app, async () => !!(await watch()) || /Are you sure/i.test(await windows(app)), 8000);
      await app.sleep(3);   // a confirmation, when one came, would be open by now
      said = `${await watch()} | ${await windows(app)}`;
      await app.screenshot('TC_CACC_258_delete');
    });

    await test.step('4. Read the warning message', async () => {
      await app.note(`the app said: ${said}`);
      // Delete is refused with the 'already reconciled' message followed by the clearing date
      expect(said, `refused: 'Voucher Already Reconcile Of Date ${today}'`).toMatch(new RegExp(`Already Reconcile\\w* Of Date\\s*${today}`, 'i'));
      // No delete confirmation is shown
      expect(said, 'no delete confirmation').not.toMatch(/Are you sure you want to delete/i);
      expect(said, 'not deleted').not.toMatch(/deleted successfully/i);
    });

    await test.step('5. Close the message and the voucher (Esc)', async () => {
      await app.click('role=button:Esc Close', { note: 'Esc Close' });
      await app.sleep(2);
      await paymentList(app);
      // the voucher stays in the list
      await app.assertVisible(`xpath=${LIST_ROW(inst)}[.//div[@col-id="tmp_amount" and contains(normalize-space(.),"1000.00")]]`, { note: `the payment of cheque ${inst} is still listed` });
    });

    await test.step(`6. Open Banking > Bank Reconciliation for ${BANK} and find the cheque`, async () => {
      await reconciliation(app);
      await reconView(app, 'E');
      const shown = await clearingOf(app, inst);
      await app.screenshot('TC_CACC_258_reconciliation');
      // In Bank Reconciliation the cheque still shows its clearing date
      expect(shown, `cheque ${inst} still shows its clearing date ${today}`).toBe(today);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (cleared) await unclear(app, inst);
      if (made) await deletePayment(app, inst);
    });
  }
});
