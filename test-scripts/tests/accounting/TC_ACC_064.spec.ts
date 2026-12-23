// TC_ACC_064: Verify purchase return with invalid date (past financial year)   (P2; scenario PR-005)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Purchase > Return (+) / list / Bill Details '#returnOfBill' from lib/outstandingMoreSteps.ts (FE_OS_042,
// live 14-Dec-2026); Entry Date 'input[id^="txtbillDate"]' from purchase/TC_PUR_020 (passed) and lib/purchaseSteps.ts.
// Test data: none (nothing may be saved). Party 'Cash Account' is the default ledger the sheet names.
// Setting: Control Room 'Purchase BackDate BIlling' = No (precondition); the fixture puts it back after the test.
// Data notes: the sheet's company QA Billing General is replaced by QA GST Billing General (os.COMPANY); the case is
// trade:all. The date typed is today-400 (always in the previous financial year, as the title says).
// QUESTION: the sheet does not know which of its two messages a past-year date shows ('Back Date Billing Not Allowed'
// or 'Invalid entry date ! Date should be between financial year.'): either one passes.
// Destructive: no data is expected to be saved; the unsaved return is left with Esc.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

const PARTY = 'Cash Account';
const REFUSED = /Back Date Billing Not Allowed|Invalid entry date/i;

/** Toast text matching `re` within `ms` (toasts last ~3 s: read from the watcher). */
async function toastLike(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms && !re.test(await toasts()); t += 500) await app.sleep(0.5);
  return toasts();
}

/** Purchase > Return list ('Purchase Return debit Note List'); returns how many return rows it draws. */
async function returnList(app: App): Promise<number> {
  await omore.purchaseList(app, 'Return');
  await app.waitText('Purchase Return');
  await app.sleep(2);
  return app.page.evaluate(() => new Set([...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window') && /\S/.test((r as HTMLElement).innerText || '')).map((r) => r.getAttribute('row-index'))).size);
}

/** In the open 'Select Party' window: search `name`, take it; the 'Bill Details' window opens. */
async function returnParty(app: App, name: string): Promise<void> {
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Party ${name}` });
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(1);
}

/** Bill-details window: 'Return of Bill' = Manual, OK. */
async function manualReturn(app: App): Promise<void> {
  await app.select('#returnOfBill', 'Manual', { note: 'Return of Bill: Manual' });
  await app.sleep(1);
  await app.click('role=button:Ok', { insideModal: true, note: 'OK' });
  await app.sleep(2);
}

test('Verify purchase return with invalid date (past financial year) → Purchase BackDate Billing = No → Purchase > Return: Cash Account, Manual → Entry Date in the previous financial year → Tab → warning toast → not saved',
  { tag: ['@TC_ACC_064', '@p2', '@accounting', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_064', createsData: false });
  let rowsBefore = 0;
  let toasts: () => Promise<string> = async () => '';

  await test.step('1. Log in and open the QA company', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Purchase BackDate BIlling = No', { note: 'Precondition: back dates blocked (put back after the test)' });
  });

  await test.step("2. Open Purchase > Return (the 'Purchase Return debit Note List' opens)", async () => {
    rowsBefore = await returnList(app);
  });

  await test.step("3. Click Create (or press F2): the tab 'Purchase Return Debit Note 1' opens and the 'Select Party' window may open by itself", async () => {
    await omore.purchaseList(app, 'Return', true);   // Purchase > Return > + (Create)
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  });

  await test.step("4. In the 'Select Party' window choose 'Cash Account' (or type it in Party Name and press Enter)", async () => {
    await returnParty(app, PARTY);
  });

  await test.step("5. In the bill-details window set 'Return of Bill' = Manual (the Bill No. field stays hidden) and click OK", async () => {
    await manualReturn(app);
  });

  await test.step('6. In Entry Date press Ctrl+A and type a date before today, e.g. a date in the previous financial year (the scenario data uses 16-04-2026)', async () => {
    await app.click('input[id^="txtbillDate"]', { note: 'Entry Date' });
    await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
    await app.fill('input[id^="txtbillDate"]', '{today-400}', { note: 'Entry Date: today - 400 days (previous financial year)' });
  });

  await test.step('7. Press Tab or click the first Product cell', async () => {
    toasts = os.watchToasts(app);
    await app.press('Tab', { target: 'input[id^="txtbillDate"]', note: 'Leave the date (Tab)' });
  });

  await test.step('8. Read the warning toast', async () => {
    const said = await toastLike(app, toasts, REFUSED, 8000);
    await app.note(`Leaving the past date said: ${said || '(nothing)'}`);
    await app.screenshot('TC_ACC_064');
    expect(said, "warning 'Back Date Billing Not Allowed' (or 'Invalid entry date ! Date should be between financial year.')").toMatch(REFUSED);
  });

  await test.step('9. Close the tab with Esc without saving', async () => {
    await os.home(app);
  });

  // expected 3: the return cannot be saved with that date; no row is added
  expect(await toasts(), 'nothing is saved').not.toMatch(/saved successfully/i);
  expect(await returnList(app), 'no row is added to the Purchase Return list').toBe(rowsBefore);
  await os.home(app);
});
