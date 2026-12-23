// TC_CPUR_152: 'Stock Recieve' = No hides Purchase > Stock Receive   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; trade:all). Company-wide setting: it is put back to Yes at the end (step 7) and the fixture
// also puts back the value it had before the test (app.ensureSetting records it; lib/crUi setAndSave tells the App).
// Control Room screen steps as lib/crUi.ts (live 14-Dec-2026: gear > Control Room > Configure, search, Esc > Save > OK,
// the app reloads). The row is select#ddl515 'Stock Recieve' (backend/config/control_room.json).
// QUESTION: the sheet types 'Stock Receive' in the search box but the setting's label is spelled 'Stock Recieve'; the spec
// types 'Stock Rec' so both spellings are found.
// Purchase menu entries are read from the side menu's Purchase group (links a#menu-3-* with a title, as lib/purchaseSteps
// purchaseMenu clicks them).
// Destructive: changes a company-wide setting and puts it back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as cr from '../../lib/crUi';

const COMPANY = 'QA Billing General';
const CSS = 'select#ddl515';
const LABEL = 'Stock Recieve';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test("'Stock Recieve' = No hides Purchase > Stock Receive → Control Room: Stock Recieve = No, Esc, Save → Purchase menu has no Stock Receive → Stock Recieve = Yes → shown again and opens the Stock Receive List",
  { tag: ['@TC_CPUR_152', '@p3', '@inventory', '@settings', '@menu'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_152', createsData: false });

  try {
    await test.step('Precondition: QA Billing General; a login with rights to change Control Room settings', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting(`${LABEL} = Yes`);   // the value put back at the end (sheet: back to Yes)
    });

    await test.step('1. Click Dashboard Settings (Settings icon) > Control Room > Configure', async () => {
      await cr.openControlRoom(app);
    });

    await test.step("2. Type 'Stock Receive' in the search box", async () => {
      await cr.search(app, 'Stock Rec');
      await app.assertVisible(CSS, { note: `the '${LABEL}' row is found` });
    });

    await test.step("3. Set 'Stock Recieve' = No", async () => {
      await app.select(CSS, 'No', { note: `${LABEL} = No` });
      await app.sleep(1);
      cr.changedInUi(app, LABEL, 'No');
    });

    await test.step('4-5. Press Esc and answer Yes to Save Changes; refresh the app if asked', async () => {
      await cr.escSave(app, 'TC_CPUR_152_saved_no');
    });

    await test.step('6. Open the Purchase menu and read its entries', async () => {
      const entries = await purchaseEntries(app);
      await app.note(`Purchase menu: ${JSON.stringify(entries)}`);
      await app.screenshot('TC_CPUR_152_menu_no');
      halt(app);
      expect(entries.length, 'the Purchase menu entries are read').toBeGreaterThan(0);
      expect(entries, "With No: 'Stock Receive' is not in the Purchase menu").not.toContain('Stock Receive');
    });

    await test.step('7. Repeat steps 1-5 with Yes', async () => {
      await cr.openControlRoom(app);
      await cr.search(app, 'Stock Rec');
      await cr.setAndSave(app, CSS, LABEL, 'Yes', 'TC_CPUR_152_saved_yes');
    });

    await test.step('8. Open the Purchase menu again', async () => {
      const entries = await purchaseEntries(app);
      await app.note(`Purchase menu: ${JSON.stringify(entries)}`);
      halt(app);
      expect(entries, "With Yes: 'Stock Receive' is shown again").toContain('Stock Receive');
      await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Stock Receive"]', { note: 'Purchase > Stock Receive' });
      await app.sleep(3);
      await app.waitText('Stock Receive List');
      await app.screenshot('TC_CPUR_152_list');
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});

/** Side menu: open the Purchase group and read the titles of its entries. */
async function purchaseEntries(app: App): Promise<string[]> {
  await pur.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  if (app.failed) return [];
  return app.page.evaluate(() => ([...document.querySelectorAll('a[id^="menu-3-"]')] as HTMLElement[])
    .filter((a) => a.getClientRects().length)
    .map((a) => (a.getAttribute('title') || a.innerText || '').trim()).filter(Boolean)).catch(() => [] as string[]);
}
