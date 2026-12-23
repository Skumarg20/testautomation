// TC_CPUR_127: 'Purchase Quotation' = Yes shows Purchase > Quotation after the page refresh   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026 on the Control Room screen steps of lib/crUi.ts (live 14-Dec-2026: gear > Control Room >
//   Configure, search, Esc > 'Save Changes ?' Save > refresh alert OK) and the side menu of purchase/TC_PUR_027 (live).
// Test data: none. Setting 'Purchase Quotation' (No is the QA baseline, backend/knowledge/control_room.yaml) is
//   ensured first, changed on the screen (crUi.changedInUi tells the App) and put back by the test teardown.
// Data notes: company QA GST Billing General (os.COMPANY). The row's dropdown is found by the row text 'Purchase Quotation'.
// QUESTION: the sheet expects the alert 'Changes in Control Room Setting, Page Needs to be Refresh'; lib/crUi.ts saw live
//   (14-Dec-2026) 'Changes in control room setting, page need to refresh.' The sheet's words are asserted.
// Destructive: changes a Control Room setting of the QA company and puts it back; no documents.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';

// ---------------------------------------------------------------- local helpers
/** The Control Room row's dropdown, found by the row's own text (as app.formSetting / crUi.readFormSetting do). */
const rowSelect = (label: string) => `xpath=(//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select)[1]`;

/** Control Room screen (crUi, live 14-Dec-2026): search `find`, set `label` = `value`, Esc > 'Save Changes ?' Save;
 *  returns the text of the alert that follows (then OK: the page refreshes). Told to the App for the put-back. */
async function crScreenSet(app: App, find: string, label: string, value: string): Promise<string> {
  await crUi.openControlRoom(app);
  if (!app.failed) await crUi.search(app, find);
  await app.select(rowSelect(label), value, { note: `${label} = ${value}` });
  await app.sleep(1);
  if (!app.failed) crUi.changedInUi(app, label, value);
  await app.press('Escape', { note: 'Esc' });
  await app.waitText('Save Changes ?');
  await app.click(crUi.SAVE_BTN, { insideModal: true, note: 'Save' });
  const box = app.page.locator('ngb-modal-window').filter({ hasText: /refresh/i }).last();
  await box.waitFor({ state: 'visible', timeout: 30000 }).catch(() => undefined);
  const said = ((await box.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  await app.note(`Alert after Save: ${said || '(none read)'}`);
  await app.click(crUi.OK_BTN, { insideModal: true, note: 'Accept the alert: OK (the page refreshes)' });
  await app.sleep(8);
  return said;
}

/** Dashboard; the left side menu's Purchase group opened (Bill shown proves the group is open). */
async function openPurchaseGroup(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]', { note: 'The Purchase menu is open (Bill shown)' });
}
const entry = (title: string) => `xpath=//a[starts-with(@id,"menu-3-") and @title="${title}"]`;
// ---------------------------------------------------------------- end of local helpers

test("'Purchase Quotation' = Yes shows Purchase > Quotation after the page refresh → Yes, Esc, Save → alert 'Changes in Control Room Setting, Page Needs to be Refresh' → refresh: Quotation shown → No: hidden",
  { tag: ['@TC_CPUR_127', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_127', createsData: false });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Purchase Quotation = No');
  let said = '';

  await test.step('1-3. Click the Settings icon on the dashboard > Control Room > Configure; search \'Quotation\'; set \'Purchase Quotation\' = Yes, press Esc and click Save', async () => {
    said = await crScreenSet(app, 'Quotation', 'Purchase Quotation', 'Yes');
  });

  await test.step('4. Read the alert', async () => {
    // QUESTION: see the header (sheet wording vs the live wording)
    expect(said, "alert 'Changes in Control Room Setting, Page Needs to be Refresh'").toMatch(/Changes in Control Room Setting,?\s*Page Needs to be Refresh/i);
  });

  await test.step('5. Refresh the page and open the Purchase menu', async () => {
    await app.reload();
    await openPurchaseGroup(app);
    await app.screenshot('TC_CPUR_127_yes');
    await app.assertVisible(entry('Quotation'), { note: 'Yes: Purchase > Quotation is shown' });
  });

  await test.step('6. Set it to No, Save, refresh and open the Purchase menu again', async () => {
    await crScreenSet(app, 'Quotation', 'Purchase Quotation', 'No');
    await app.reload();
    await openPurchaseGroup(app);
    await app.screenshot('TC_CPUR_127_no');
    await app.assertNotVisible(entry('Quotation'), { note: 'No: Quotation is hidden' });
    await os.home(app);
  });
});
