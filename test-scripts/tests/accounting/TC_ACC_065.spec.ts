// TC_ACC_065: Verify purchase return without product details   (P2; scenario PR-006)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Purchase > Return (+) / list / Bill Details '#returnOfBill' / Mode Of Payment from
// lib/outstandingMoreSteps.ts (FE_OS_042, live 14-Dec-2026).
// Test data: none (no item needed; nothing may be saved). Party 'Cash Account' is the default ledger the sheet names.
// Data notes: the sheet's company QA Billing General is replaced by QA GST Billing General (os.COMPANY); trade:all.
// Destructive: no data is expected to be saved; one save is tried and must be refused.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

const PARTY = 'Cash Account';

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

test('Verify purchase return without product details → Purchase > Return: Cash Account, Manual, today → empty product grid → F10 Save → "Please select minimum one item!" → no Mode Of Payment window, no Dr. Note saved',
  { tag: ['@TC_ACC_065', '@p2', '@accounting', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_065', createsData: true });
  let rowsBefore = 0;
  let said = '';

  await test.step('1. Log in and open the QA company', async () => {
    await app.useCompany(os.COMPANY);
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

  await test.step('6. Keep Entry Date = today', async () => {
    await app.note('Entry Date: today, unchanged');
  });

  await test.step('7. Leave the product grid empty (do not pick any item)', async () => {
    await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close Select Item if it opened by itself' });
    await app.sleep(1);
  });

  await test.step("8. Click 'F10 / End Save' (or press F10)", async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End Save' });
    said = await toastLike(app, toasts, /Please select minimum one item/i, 8000);
    await app.note(`Save without a product said: ${said || '(nothing)'}`);
    await app.screenshot('TC_ACC_065');
    expect(said, "Save is refused with 'Please select minimum one item!'").toMatch(/Please select minimum one item/i);
    expect(/Mode Of Payment/i.test(await omore.windowsText(app)), "the 'Mode Of Payment' window does not open").toBe(false);
    expect(said, 'no Dr. Note is saved').not.toMatch(/saved successfully/i);
  });

  await test.step('9. Close the tab with Esc without saving', async () => {
    await os.home(app);
  });

  expect(await returnList(app), 'no Dr. Note is added to the list').toBe(rowsBefore);
  await os.home(app);
});
