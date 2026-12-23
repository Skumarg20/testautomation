// TC_CPUR_139: Enable / disable Purchase Return Challan in Control Room   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026 on the Control Room screen steps of lib/crUi.ts (live 14-Dec-2026: gear > Control Room >
//   Configure, search, Esc > 'Save Changes ?' Save > refresh alert OK) and the side menu of purchase/TC_PUR_027 (live).
// Test data: none. Setting 'Purchase Return Challan' (No is the QA baseline, backend/knowledge/control_room.yaml) is
//   ensured first, changed on the screen (crUi.changedInUi tells the App) and put back by the test teardown.
// Data notes: company QA GST Billing General (os.COMPANY). The row's dropdown is found by the row text 'Purchase Return Challan'.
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

test('Enable / disable Purchase Return Challan in Control Room → Yes: Purchase > Return Challan shown (/purchase/purchasereturnchallan) → No: hidden',
  { tag: ['@TC_CPUR_139', '@p3', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_139', createsData: false });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Purchase Return Challan = No');

  await test.step("1-2. Control Room > Configure, search 'Purchase Return Challan'; set Yes, Esc, Save, refresh", async () => {
    await crScreenSet(app, 'Purchase Return Challan', 'Purchase Return Challan', 'Yes');
    await app.reload();
  });

  await test.step("3. Open the Purchase menu and look for 'Return Challan'", async () => {
    await openPurchaseGroup(app);
    await app.assertVisible(entry('Return Challan'), { note: 'Yes: Purchase > Return Challan is shown' });
    await app.click(entry('Return Challan'), { note: 'Purchase > Return Challan' });
    await app.waitText('Return Challan');
    await app.sleep(2);
    const url = app.page.url();
    await app.screenshot('TC_CPUR_139_yes');
    if (!app.failed) expect(url, 'Yes: Return Challan opens /purchase/purchasereturnchallan').toContain('/purchase/purchasereturnchallan');
  });

  await test.step('4. Set No, Save, refresh, look again', async () => {
    await crScreenSet(app, 'Purchase Return Challan', 'Purchase Return Challan', 'No');
    await app.reload();
    await openPurchaseGroup(app);
    await app.screenshot('TC_CPUR_139_no');
    await app.assertNotVisible(entry('Return Challan'), { note: 'No: Return Challan is hidden' });
    await os.home(app);
  });
});
