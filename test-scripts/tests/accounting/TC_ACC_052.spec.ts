// TC_ACC_052: Create receipt with short amount - store for reuse   (P2; scenario RC-002)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced; its selectors
// (Receipt list, ledger window '#txt-ledgerLinkID-0', '#txt-drAmount-0' / '#txt-crAmount-0') are the ones
// lib/outstandingSteps.ts receiptTo uses live (FE_OS_005-011, 11-Dec-2026).
// Test data: none made; the receipt books the default ledger 'Additional Charges On Free Items' (as the sheet says).
// Data notes: the sheet's company QA Chemist is replaced by QA GST Billing General (os.COMPANY): the case is
// trade:all and the receipt / ledger screens are the ones the Outstanding specs ran live there.
// The expected balance move is derived from the data the script types: Amount 10000 + Short Amount 500 = 10500 Cr.
// Destructive: saves a receipt voucher (kept, as the sheet says), only in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

const LEDGER = 'Additional Charges On Free Items';
const AMOUNT = 10000;
const SHORT = 500;

/** '1,000.00 Dr' -> 1000, '1,000.00 Cr' -> -1000 */
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);

/** Digits typed one by one (the grid's amount box drops a fast fill), as os.receiptTo does. */
async function typeDigits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

/** Rows of the Receipt Voucher List (open now) that book `ledger`. */
async function listRowsOf(app: App, ledger: string): Promise<number> {
  return app.page.locator(`xpath=//div[@role="row"][@row-index][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]]`).count();
}

test('Create receipt with short amount - store for reuse → Receipt: Cash Account, Additional Charges On Free Items, Amount 10000, Short Amount 500, narration → Save → success toast → ledger balance down by 10500 → voucher listed in This Week',
  { tag: ['@TC_ACC_052', '@p2', '@accounting', '@receipt'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_052', createsData: true });
  await app.useCompany(os.COMPANY);

  // precondition: the current balance of the ledger
  const before = await omore.ledgerBalance(app, LEDGER);
  await app.note(`Balance of ${LEDGER} before: ${before}`);
  let rowsBefore = 0;

  await test.step('1. Open Accounting Trans. > Receipt (the Receipt voucher list opens)', async () => {
    await os.home(app);
    await app.openScreen('receipt');
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    await app.click('#txtthisweek', { optional: true, note: 'This Week' });
    await app.sleep(2);
    rowsBefore = await listRowsOf(app, LEDGER);
    await app.note(`Receipts of ${LEDGER} in the list before: ${rowsBefore}`);
  });

  await test.step('2. Press Create/F2 to open a new voucher; if a preferences window opens click Save', async () => {
    await app.press('F2', { note: 'Create/F2' });
    await app.sleep(4);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]', { optional: true, insideModal: true, note: 'Preferences window: Save' });
  });

  await test.step("3. In the Receipt Mode box ('Search here..') type 'Cash Account' and pick it from the list", async () => {
    // Cash Account is the mode the voucher offers first: Enter takes it (os.receiptTo, live 11-Dec-2026)
    await app.press('Enter', { note: 'Receipt Mode: Cash Account' });
    await app.sleep(1.5);
  });

  await test.step("4. Click the Account cell of the first grid row, type 'Additional Charges On Free Items' in the ledger window search box and click it", async () => {
    // 17-Dec-2026 live: after the Mode Enter the Account cell can have focus without its edit box yet;
    // click the cell first (as the sheet step says), then Space opens the ledger window
    if (!(await app.page.locator('#txt-ledgerLinkID-0:visible').count())) {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]', { note: 'Account cell of row 1' });
      await app.sleep(1);
    }
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', note: 'Open the ledger window' });
    await app.waitText('Ledger Master');
    await app.sleep(1);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', LEDGER, { insideModal: true, note: `Search ${LEDGER}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${LEDGER}"]`, { insideModal: true, note: LEDGER });
    await app.press('Enter');
    await app.sleep(3);
  });

  await test.step("5. Keep today's date in the Date cell (DD-MM-YYYY) and press Enter", async () => {
    // the date cell keeps today's date: nothing typed (the amount below is typed into its own cell)
    await app.note('Date: today, unchanged');
  });

  await test.step('6. In Amount type 10000 and press Enter', async () => {
    await typeDigits(app, '#txt-drAmount-0', AMOUNT);
    await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${AMOUNT}` });
    await app.sleep(2);
  });

  await test.step('7. In Short Amount type 500 and press Enter; if the ledger window opens close it with Esc', async () => {
    await typeDigits(app, '#txt-crAmount-0', SHORT);
    await app.press('Enter', { target: '#txt-crAmount-0', note: `Short Amount ${SHORT}` });
    await app.sleep(2);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the ledger window' });
    await app.sleep(1);
  });

  await test.step("8. In 'Narration' type 'Receipt with short amount'", async () => {
    // the Narration box is the voucher form's 'remark' control (voucher.component.ts, voucherForm.get('remark'))
    await app.fill('xpath=(//*[@formcontrolname="remark"]/descendant-or-self::*[self::textarea or self::input])[1]', 'Receipt with short amount', { note: 'Narration' });
    await app.assertValue('xpath=(//*[@formcontrolname="remark"]/descendant-or-self::*[self::textarea or self::input])[1]', 'Receipt with short amount', { note: 'Narration typed' });
  });

  await test.step('9. Note the voucher number in the grid (Voucher No. column), then press End (Save); if a save window opens click Save', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'End / F10 Save' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]', { optional: true, insideModal: true, note: 'Save window: Save' });
    await app.waitText('Receipt Voucher Saved Successfully');
    expect(await toasts(), 'a green success toast: the voucher is saved').toMatch(/Saved Successfully/i);
    await app.click('role=button:Close', { optional: true, insideModal: true, note: 'Close the print window' });
    await os.home(app);
  });

  // expected 2: the ledger balance goes down (towards Credit) by Amount 10000 + Short Amount 500
  const after = await omore.ledgerBalance(app, LEDGER);
  await app.note(`Balance of ${LEDGER}: before ${before}, after ${after}`);
  expect(signed(after), `${LEDGER} goes down by ${AMOUNT + SHORT}`).toBeCloseTo(signed(before) - (AMOUNT + SHORT), 2);

  // expected 3: the voucher is kept and listed under This Week
  await os.home(app);
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  await app.click('#txtthisweek', { optional: true, note: 'This Week' });
  await app.sleep(3);
  // QUESTION: no live selector for the Voucher No. column of the voucher grid; the new voucher is found as one more
  // row of the ledger in the list (the list may draw only the rows in view when it is long)
  expect(await listRowsOf(app, LEDGER), 'the new receipt is listed under This Week').toBe(rowsBefore + 1);
  await app.screenshot('TC_ACC_052');
  await os.home(app);
});
