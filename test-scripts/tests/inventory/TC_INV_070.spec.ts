// TC_INV_070: Delete an unused rack   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet: any trade works, the Store / Rack masters are the same in every trade).
// Test data the script makes itself: a NEW rack per run, QA-Rack-Del_<time> (sheet: QA-Rack-Del), in the default store
// (Main Store), set on no item - so "not set on any item" is true by construction.
// Screens: Rack List route /mstr/rack and the rack form (name box form control 'name', Store Name #storeNameDrp) from
// backend/knowledge/inventory.yaml (Rack); row Delete button and the Yes of the confirmation as the Item List
// (masters/TC_CMAS_077). Never seen live: TODO live.
// QUESTION: the sheet names the URL /rack; the knowledge base (and TC_CMAS_077) use /mstr/rack - /mstr/rack is opened.
// Destructive: creates one rack and deletes it (the case itself), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Chemist';
const RACK_ROUTE = '/mstr/rack';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${n}"]]`;
const RACK_NAME = '[formcontrolname="name"] >> visible=true';
const SAVE_BTN = 'xpath=//button[contains(normalize-space(.),"Save")] >> visible=true';
const YES = 'ngb-modal-window #btnYes >> visible=true';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Delete an unused rack → Rack List → search the new rack → Delete → "Are you sure you want to delete the selected Record?" → Yes → "Record Deleted Successfully", rack no longer listed',
  { tag: ['@TC_INV_070', '@p2', '@inventory', '@rack'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_070', createsData: true });
  const rack = os.freshName('QA-Rack-Del');
  let asked = '';
  let said = '';

  try {
    await test.step('Precondition: QA Chemist; rack QA-Rack-Del exists and is not set on any item (made now, fresh name)', async () => {
      await app.useCompany(COMPANY);
      await createRack(app, rack);
    });

    await test.step('1. Open Master > Inventory Master > Rack (or type /rack after the app URL if the menu has no Rack entry)', async () => {
      await os.home(app);
      await app.goto(RACK_ROUTE, { note: 'Rack List' });
    });

    await test.step('2. Wait for the "Rack List" grid (columns Rack | Store | Action)', async () => {
      await app.waitText('Rack List');
      await app.sleep(2.5);
      halt(app);
      for (const col of ['Rack', 'Store', 'Action']) {
        expect(await app.page.locator(`xpath=//*[contains(@class,"ag-header-cell")][normalize-space(.)="${col}"]`).count(), `the Rack List has a ${col} column`).toBeGreaterThan(0);
      }
    });

    await test.step('3. Search for QA-Rack-Del', async () => {
      await app.fill(SEARCH, rack, { note: `Search ${rack}` });
      await app.sleep(2.5);
      halt(app);
      expect(await app.page.locator(`xpath=${ROW(rack)}`).count(), 'the rack is listed before the delete').toBeGreaterThan(0);
    });

    await test.step('4. Click Delete on its row', async () => {
      await app.click(`xpath=${ROW(rack)}//div[@col-id][normalize-space()="${rack}"]`, { note: `Row ${rack}` });
      await app.click(`xpath=${ROW(rack)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete on the row of ${rack}` });
      await app.sleep(1.5);
    });

    await test.step('5. Read the confirmation', async () => {
      await app.waitText('Are you sure you want to delete');
      asked = (await om.windowsText(app)).replace(/\s+/g, ' ');
      await app.note(`confirmation: ${asked}`);
      halt(app);
      expect(asked, 'Confirmation "Are you sure you want to delete the selected Record?"').toMatch(/Are you sure you want to delete the selected Record\?/i);
    });

    await test.step('6. Click Yes', async () => {
      const toasts = os.watchToasts(app);
      await app.click(YES, { insideModal: true, note: 'Yes' });
      for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
      said = await toasts();
      await app.note(`after Yes: ${said}`);
      halt(app);
      expect(said, 'Toast "Record Deleted Successfully"').toMatch(/Record Deleted Successfully/i);
    });

    await test.step('7. Search again for QA-Rack-Del', async () => {
      await rackList(app, rack);
      await app.screenshot('TC_INV_070');
      halt(app);
      expect(await app.page.locator(`xpath=${ROW(rack)}`).count(), 'QA-Rack-Del is no longer listed').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteRackIfListed(app, rack);   // only when the case's own delete did not happen
      await os.home(app);
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps (Rack master)

/** Dashboard, then the Rack List (searched for `name` when given). */
async function rackList(app: App, name?: string): Promise<void> {
  await os.home(app);
  await app.goto(RACK_ROUTE, { note: 'Master > Inventory Master > Rack (Rack List)' });
  await app.waitText('Rack List');
  await app.sleep(2.5);
  if (name) {
    await app.fill(SEARCH, name, { note: `Search ${name}` });
    await app.sleep(2.5);
  }
}

/** Test data: a new rack `name` in the default store (Main Store): Create/F2, name, Save; must say saved. */
async function createRack(app: App, name: string): Promise<void> {
  await rackList(app);
  await app.press('F2', { note: 'Create/F2: new rack' });
  await app.sleep(2);
  await app.fill(RACK_NAME, name, { note: `Rack ${name} (Store Name: the default, Main Store)` });
  const toasts = os.watchToasts(app);
  await app.click(SAVE_BTN, { note: 'Save (F10)' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  const said = await toasts();
  await app.note(`TEST DATA: rack ${name}: ${said}`);
  halt(app);
  expect(said, `test data: rack ${name} is saved`).toMatch(/saved successfully/i);
  await os.home(app);
}

/** Clean-up: delete rack `name` when it is still listed. */
async function deleteRackIfListed(app: App, name: string): Promise<void> {
  await rackList(app, name);
  if (!(await app.page.locator(`xpath=${ROW(name)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${ROW(name)}//div[@col-id][normalize-space()="${name}"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click(YES, { insideModal: true, note: 'Yes' });
  await app.sleep(2.5);
}
