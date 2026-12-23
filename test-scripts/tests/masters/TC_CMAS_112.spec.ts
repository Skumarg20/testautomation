// TC_CMAS_112: Delete a Manufacturer used by an item is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Manufacturer Required = Yes is set so the item shows MFR Name (No in the baseline; the fixture puts it back).
// Test data the script makes itself: a NEW manufacturer QA_MFR_112_<time> (instead of QA_MFR_1) and a NEW item
// QA_Itm_112_<time> (lib/testData.ensureItem) whose MFR Name is set to it (Modify Item > Advance Info > Other Info > MFR
// Name > Update). Clean-up: the item, then the manufacturer.
// Selectors: side-menu search > 'Master / Inventory Master / Manufacturer', #txtName (backend/knowledge/inventory.yaml); list
// row Delete + 'Are you sure you want to delete' (masters/TC_CMAS_090); 'Advance Info' / 'Other Info' / 'MFR Name' on the
// item (masters/TC_CMAS_072); Item List / Modify Item (lib/testData).
// TODO live: the item's MFR Name box has no known id (KB: itemmfrlinkid); found by its label. The refusal text is not known
// (KB: delete blocked when an item's itemmfrlinkid points at it, DAL Manufacturer.cs:233-242).
// Destructive: creates a manufacturer and an item; both removed at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
import { getToasts, pageNow } from '../../lib/safety';

const MFR_BOX = 'xpath=(//*[not(self::script)][normalize-space(text())="MFR Name"]/following::input[1])[1]';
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

async function mfrList(app: App, search?: string): Promise<void> {
  await menu(app, 'Manufacturer', 'Master / Inventory Master / Manufacturer');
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

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the open window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

test('Delete a Manufacturer used by an item is refused → Manufacturer QA_MFR_112 set on item QA_Itm_112 → Manufacturer list Delete → Yes → refused, still listed',
  { tag: ['@TC_CMAS_112', '@p2', '@masters', '@manufacturer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_112', createsData: true });
  const mfr = os.freshName('QA_MFR_112');
  const item = os.freshName('QA_Itm_112');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Manufacturer Required = Yes');
      // precondition data: the manufacturer, and an item that uses it
      await mfrList(app);
      await app.press('F2', { note: 'Create manufacturer' });
      await app.sleep(2);
      await app.fill('#txtName', mfr, { note: `M.F.R. Name ${mfr}` });
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await closeWindow(app);
      await ensureItem(app, item);
      await itemList(app, item);
      await app.click(`xpath=${itemRowX(item)}`, { note: `Row ${item}` });
      await app.click(`xpath=${itemRowX(item)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${item}` });
      await app.waitText('Modify Item');
      await app.sleep(2);
      await app.clickText('Advance Info', { exact: false });
      await app.sleep(1);
      await app.clickText('Other Info', { exact: false });
      await app.sleep(1);
      await app.fill(MFR_BOX, mfr, { note: `MFR Name ${mfr}` });
      await app.sleep(2);
      await app.press('Enter');
      await app.sleep(1);
      await app.assertValue(MFR_BOX, mfr, { note: `the item's MFR Name is ${mfr}` });
      await app.press('F10', { note: 'Update the item' });
      await app.waitText('Successfully');
      await app.sleep(2);
      await home(app);
    });

    await test.step('2-3. Open Master > Inventory Master > Manufacturer; search QA_MFR_1, click Delete', async () => {
      await mfrList(app, mfr);
      await app.click(`xpath=${rowX(mfr)}`);
      await app.click(`xpath=${rowX(mfr)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${mfr}` });
      await app.sleep(2);
    });

    let t0 = 0;
    await test.step('4. Click Yes', async () => {
      t0 = await pageNow(app.page);
      // the confirmation may not come at all when the app refuses at once
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes (when asked)' });
      await app.sleep(3);
    });

    await test.step('5. Read the message and search QA_MFR_1 again', async () => {
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      await app.note(`Delete of a manufacturer in use: the app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(said, 'deletion refused while an item uses it (no delete done message)').not.toMatch(/deleted successfully|delete successfully/i);
      await mfrList(app, mfr);
      await app.assertVisible(`xpath=${rowX(mfr)}`, { note: `${mfr} still listed` });
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await itemList(app, item);
      await app.click(`xpath=${itemRowX(item)}`, { optional: true });
      await app.click(`xpath=${itemRowX(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${item}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await mfrList(app, mfr);
      await app.click(`xpath=${rowX(mfr)}`, { optional: true });
      await app.click(`xpath=${rowX(mfr)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${mfr}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
