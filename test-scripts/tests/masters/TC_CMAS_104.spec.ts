// TC_CMAS_104: Delete a Salt linked to an item is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA Chemist instead of the sheet's QA Billing General ('any QA test company works'): Salt Master = Yes is its QA
// baseline, so Create/Modify Item shows the Salt box input#salt (masters/TC_CMAS_069, seen live 11-Dec-2026).
// Test data the script makes itself: a NEW salt QA_Salt_104_<time> (instead of QA_Salt_1) and a NEW item
// QA_Itm_104_<time> (lib/testData.ensureItem) whose Salt is set to it (Modify Item > Salt > Update). Clean-up: the item,
// then the salt.
// Selectors: side-menu search > 'Master / Inventory Master / Salt', #txtSaltName (backend/knowledge/inventory.yaml), list
// row Edit/Delete + 'Are you sure you want to delete' (masters/TC_CMAS_090, 124), Item List / Modify Item (lib/testData).
// QUESTION: the KB found no usage check in usp_SALTMasterDelete (the sheet marks it UNVERIFIED). The sheet's expected result
// is asserted: the delete is refused and the salt stays; if it fails, the salt was deleted while in use (log a defect,
// the item's Salt read in step 6 is in the log).
// Destructive: creates a salt and an item; both removed at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';
const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;
const itemRowX = (item: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search (masters/TC_CMAS_124, passed): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

async function saltList(app: App, search?: string): Promise<void> {
  await menu(app, 'Salt', 'Master / Inventory Master / Salt');
  if (search) {
    await app.fill('input[placeholder="Search here.."]', search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

async function itemList(app: App, item: string): Promise<void> {
  await home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
}

async function openItem(app: App, item: string): Promise<void> {
  await itemList(app, item);
  await app.click(`xpath=${itemRowX(item)}`, { note: `Row ${item}` });
  await app.click(`xpath=${itemRowX(item)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${item}` });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the open window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

test('Delete a Salt linked to an item is refused → Salt QA_Salt_104 set on item QA_Itm_104 → Salt list Delete → Yes → refused, the salt stays → the item still shows the salt',
  { tag: ['@TC_CMAS_104', '@p2', '@masters', '@salt'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_104', createsData: true });
  const salt = os.freshName('QA_Salt_104');
  const item = os.freshName('QA_Itm_104');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);   // QA Chemist: see the note at the top
      await app.ensureSetting('Salt Master = Yes');
      // precondition data: the salt, and an item that uses it
      await saltList(app);
      await app.press('F2', { note: 'Create salt' });
      await app.sleep(2);
      await app.fill('#txtSaltName', salt, { note: `Salt Name ${salt}` });
      await app.press('F10', { note: 'Save' });
      await app.waitText('Successfully');
      await app.sleep(2);
      await closeWindow(app);
      await ensureItem(app, item);
      await openItem(app, item);
      await app.fill('input#salt', salt, { note: `Salt ${salt}` });
      await app.sleep(2);
      await app.press('Enter');
      await app.sleep(1);
      await app.assertValue('input#salt', salt, { note: `the item's Salt is ${salt}` });
      await app.press('F10', { note: 'Update the item' });
      await app.waitText('Successfully');
      await app.sleep(2);
      await home(app);
    });

    await test.step('2-3. Open Master > Inventory Master > Salt; search QA_Salt_1', async () => {
      await saltList(app, salt);
      await app.assertVisible(`xpath=${rowX(salt)}`);
    });

    let t0 = 0;
    await test.step('4. Click Delete, then Yes', async () => {
      await app.click(`xpath=${rowX(salt)}`);
      t0 = await pageNow(app.page);
      await app.click(`xpath=${rowX(salt)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${salt}` });
      await app.sleep(2);
      // the confirmation may not come at all when the app refuses at once
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes (when asked)' });
      await app.sleep(3);
    });

    await test.step('5. Read the message and search QA_Salt_1 again', async () => {
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      await app.note(`Delete of a salt in use: the app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(said, 'the delete is not reported as done').not.toMatch(/deleted successfully|delete successfully/i);
      await saltList(app, salt);
      await app.assertVisible(`xpath=${rowX(salt)}`, { note: `deletion refused while an item uses the salt: ${salt} stays` });
    });

    await test.step('6. Open the item and read its Salt', async () => {
      await openItem(app, item);
      const s = await app.readValue('input#salt', 'itemSalt', { note: "the item's Salt after the delete attempt" });
      if (!app.failed) expect(s, `the item still shows Salt ${salt}`).toBe(salt);
      await app.press('Escape');
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await itemList(app, item);
      await app.click(`xpath=${itemRowX(item)}`, { optional: true });
      await app.click(`xpath=${itemRowX(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${item}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await saltList(app, salt);
      await app.click(`xpath=${rowX(salt)}`, { optional: true });
      await app.click(`xpath=${rowX(salt)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${salt}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
