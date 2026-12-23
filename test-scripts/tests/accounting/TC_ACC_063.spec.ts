// TC_ACC_063: Verify purchase return without vendor name   (P2; scenario PR-004)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Purchase > Return (+) / list from lib/outstandingMoreSteps.ts (FE_OS_042, live 14-Dec-2026); Party Name
// '[formcontrolname="ledgerName"]' as in lib/outstandingSteps.ts.
// Test data: none (no master data needed; nothing may be saved).
// Data notes: the sheet's company QA Billing General is replaced by QA GST Billing General (os.COMPANY), where the
// purchase return screens ran live; the case is trade:all. The app checks the items first (sheet), so the refusal
// is 'Please select minimum one item!'.
// Destructive: no data is expected to be saved; one save is tried and must be refused.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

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

test('Verify purchase return without vendor name → Purchase > Return > Create → Select Party closed, Party Name empty, no product → F10 Save → "Please select minimum one item!" → no Dr. Note saved',
  { tag: ['@TC_ACC_063', '@p2', '@accounting', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_063', createsData: true });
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
    await app.sleep(2);
  });

  await test.step("4. If the 'Select Party' window opened, close it without choosing a party (Esc)", async () => {
    await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party without a party' });
    await app.sleep(1.5);
  });

  await test.step('5. Leave Party Name empty', async () => {
    await app.assertValue('[formcontrolname="ledgerName"]', '', { note: 'Party Name stays empty' });
  });

  await test.step('6. Do not add any product line', async () => {
    await app.note('No product line added');
  });

  await test.step("7. Click the Save button 'F10 / End Save' (or press F10)", async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End Save' });
    said = await toastLike(app, toasts, /Please select minimum one item/i, 8000);
    await app.note(`Save without party and items said: ${said || '(nothing)'}`);
    await app.screenshot('TC_ACC_063');
    expect(said, "Save is refused with 'Please select minimum one item!'").toMatch(/Please select minimum one item/i);
    expect(said, 'nothing is saved').not.toMatch(/saved successfully/i);
  });

  await test.step('8. Close the tab with Esc and confirm leaving if asked', async () => {
    await os.home(app);   // Esc, and Yes to 'Transaction data will be loss ... close?'
  });

  // expected 3: no Purchase Return is created (the list draws no more rows than before)
  expect(await returnList(app), 'the list shows no new Dr. Note').toBe(rowsBefore);
  await os.home(app);
});
