// TC_CPUR_115: 'Purchase Challan' = No hides Purchase > Challan; Yes shows it   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026 on the Control Room screen steps of lib/crUi.ts (live 14-Dec-2026: gear > Control Room >
//   Configure, search, Esc > 'Save Changes ?' Save > refresh alert OK) and the side menu of purchase/TC_PUR_027 (live).
// Test data: none. Setting 'Purchase Challan' (Yes is the QA baseline, backend/knowledge/control_room.yaml) is
//   ensured first, changed on the screen (crUi.changedInUi tells the App) and put back by the test teardown.
// Data notes: company QA GST Billing General (os.COMPANY). The row's dropdown is found by the row text 'Purchase Challan'.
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

test("'Purchase Challan' = No hides Purchase > Challan; Yes shows it → No: no Challan in the Purchase menu → Yes: Purchase > Challan shown and opens its list",
  { tag: ['@TC_CPUR_115', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_115', createsData: false });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Purchase Challan = Yes');

  await test.step('1-3. Dashboard > Settings icon > Control Room > Configure; type \'Purchase Challan\' in the search box; set \'Purchase Challan\' = No, press Esc and click Save', async () => {
    await crScreenSet(app, 'Purchase Challan', 'Purchase Challan', 'No');
  });

  await test.step("4. Accept the alert 'Changes in Control Room Setting, Page Needs to be Refresh' and refresh the page", async () => {
    await app.reload();
    await os.home(app);
  });

  await test.step("5. Open the Purchase menu in the left side menu and look for 'Challan'", async () => {
    await openPurchaseGroup(app);
    await app.screenshot('TC_CPUR_115_no');
    await app.assertNotVisible(entry('Challan'), { note: "No: 'Challan' is not in the Purchase menu" });
  });

  await test.step("6. Set 'Purchase Challan' = Yes, Save, refresh", async () => {
    await crScreenSet(app, 'Purchase Challan', 'Purchase Challan', 'Yes');
    await app.reload();
  });

  await test.step('7. Open the Purchase menu again', async () => {
    await openPurchaseGroup(app);
    await app.assertVisible(entry('Challan'), { note: 'Yes: Purchase > Challan is shown' });
    await app.click(entry('Challan'), { note: 'Purchase > Challan' });
    await app.waitText('Purchase Challan List', { note: 'Yes: it opens its list' });
    await app.screenshot('TC_CPUR_115_yes');
    await os.home(app);
  });
  void expect;
});
