// TC_INV_028: Open Store List from the Inventory Master dropdown   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet). Predefined stores Main Store and Scrap Store are only READ (never edited / deleted).
// Screens (never recorded live; backend/knowledge/inventory.yaml 'Store': /mstr/store, Store Name #txtStoreName,
// Store Code #txtStoreCode, buttons Create/F2, Save (F10), Clear (F9), Close (Esc); lib/data/screens.json 'store' =
// Master > Inventory Master > Store). TODO live: header captions, row button ids, the list's search box.
// Nothing is saved: the store form is closed with Close (Esc); the row count of the list is compared before / after.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Billing General';
const BOX = 'xpath=(//input[contains(@placeholder,"Search") and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)])[1]';
const HEAD = (h: string) => `xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="${h}"]`;
const SROW = (n: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${n}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const rowCount = (app: App) => app.page.locator('xpath=//div[@role="row"][@row-index][not(ancestor::div[contains(@class,"ag-header")])][.//div[@col-id][normalize-space()!=""]]').count();

async function storeList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('store', { note: 'Master > Inventory Master > Store' });
  await app.waitText('Store Name');
  await app.sleep(3);
}

test('Open Store List from the Inventory Master dropdown → QA Billing General → Store List: Store Name / Action columns, Search, Create/F2 → Main Store and Scrap Store listed → search "Scrap" puts Scrap Store on top → row edit / delete → F2 store form (Store Code, Store Name), closed, nothing saved',
  { tag: ['@TC_INV_028', '@p2', '@inventory', '@store'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_028', createsData: false });
  let before = 0;

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(CO);
    });

    await test.step('2. Open Master > Inventory Master > Store (Store List, address /mstr/store)', async () => {
      await storeList(app);
      halt(app);
      expect(app.page.url(), 'the address is /mstr/store').toContain('/mstr/store');
    });

    await test.step('3. Look at the grid columns', async () => {
      await app.assertVisible(HEAD('Store Name'), { note: 'column Store Name' });
      await app.assertVisible(HEAD('Action'), { note: 'column Action' });
      await app.assertVisible(BOX, { note: 'a Search box' });
      await app.assertVisible('xpath=//button[contains(normalize-space(.),"Create")]', { note: 'a Create/F2 button' });
      await app.assertVisible(`xpath=${SROW('Main Store')}`, { note: 'Main Store is listed' });
      await app.assertVisible(`xpath=${SROW('Scrap Store')}`, { note: 'Scrap Store is listed' });
      halt(app);
      before = await rowCount(app);
    });

    await test.step("4. Type 'Scrap' in the search box", async () => {
      await app.fill(BOX, 'Scrap', { note: 'Search Scrap' });
      await app.sleep(2.5);
      await app.assertVisible(`xpath=//div[@role="row"][@row-index="0"][.//div[@col-id][normalize-space()="Scrap Store"]]`, { note: "search moves 'Scrap Store' to the top" });
    });

    await test.step('5. Look at the buttons of a row', async () => {
      await app.assertVisible(`xpath=(${SROW('Scrap Store')}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit") or contains(@title,"Edit")])[1]`, { note: 'Action: edit' });
      await app.assertVisible(`xpath=(${SROW('Scrap Store')}//button[starts-with(@id,"Griddeletetbtn") or contains(@class,"delete") or contains(@title,"Delete")])[1]`, { note: 'Action: delete (never clicked)' });
    });

    await test.step('6. Press F2 and look at the Store form; close it with Close (Esc)', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.sleep(2.5);
      await app.assertVisible('#txtStoreCode', { note: 'Store Code' });
      await app.assertVisible('#txtStoreName', { note: 'Store Name' });
      await app.click('xpath=//button[contains(normalize-space(.),"Close")]', { note: 'Close (Esc)' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving (when asked)' });
      await app.sleep(1.5);
      await storeList(app);
      halt(app);
      expect(await rowCount(app), 'nothing is saved: the Store List has the same rows').toBe(before);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
