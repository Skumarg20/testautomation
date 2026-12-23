// TC_CPUR_186: Set item Min. and Max. Quantity in Modify Item > Advance Info > Quantity   (P2; QA Billing General)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it changed the min / max of the shared item QA_Item_GST12, which
// other cases sell and buy (the 'maximum level crossed' purchase checks read it), and never put it back.
// Test data the script makes itself: a NEW item QA_MinMax186_<ddHHmmss> (the sheet's QA_Item_GST12: Unit PCS, HSN/SAC
// 12345678, GST Sale - 12%, Company Others, no opening stock); it is deleted at the end.
// Selectors: Create Item lookups picked from their suggestion list (masters/TC_MSTR_005, passed); row + F3 = 'Modify Item'
// (masters/TC_MSTR_012); 'Advance Info' checkbox #moreInfo and the labels 'Min. Quantity' / 'Max. Quantity' (careportal
// 297130; backend/knowledge/inventory.yaml 'Advance Info > Quantity'); Update = the form's Save/Update button.
// Destructive: creates an item, sets its min / max, deletes it at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const SEARCH = 'input[placeholder="Search here.."]';
const MIN = 'xpath=//label[contains(normalize-space(),"Min. Quantity")]/following::input[1]';
const MAX = 'xpath=//label[contains(normalize-space(),"Max. Quantity")]/following::input[1]';
/** The item fields compared before / after the Update ('No other item field has changed'). */
const FIELDS: [string, string][] = [['Product', '#txtProduct'], ['Unit 1st', '#unit'], ['HSN/SAC', '#hsn'], ['Tax Category', '#taxxCategory'],
  ['Company', '#txtcompName'], ['M.R.P', '#txtmrp'], ['Purchase Rate', '#txtprate'], ['Sale Rate', '#txtratea']];
const itemRow = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]`;

const pickOption = async (app: App, box: string, typed: string, option: string) => {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()="${option}"]`, { note: `Pick ${option}` });
  await app.sleep(1);
};

async function itemList(app: App, search: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: "Master > Inventory Master > Item ('Items' window, Alt+I)" });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill(SEARCH, search, { note: `Search ${search}` });
  await app.sleep(3);
}

/** Search the item, select its row, F3 (Edit): 'Modify Item'. */
async function openModify(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${itemRow(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.press('F3', { note: 'Edit (F3)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', name);
}

/** 'Advance Info' ticked and its 'Quantity' section shown. */
async function advanceQuantity(app: App): Promise<void> {
  await app.click('#moreInfo:not(:checked)', { optional: true, note: "Tick 'Advance Info' (when not ticked)" });
  await app.sleep(1.5);
  await app.clickText('Quantity', { optional: true, note: "'Quantity' section" });
  await app.sleep(1);
  await app.assertVisible(MIN, { note: 'Min. Quantity is shown' });
  await app.assertVisible(MAX, { note: 'Max. Quantity is shown' });
}

async function readFields(app: App): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [label, sel] of FIELDS) {
    out[label] = app.failed ? '' : (await app.page.locator(sel).first().inputValue({ timeout: 3000 }).catch(() => '(not shown)')).trim();
  }
  return out;
}

async function typeNumber(app: App, sel: string, value: number, label: string): Promise<void> {
  await app.click(sel);
  await app.press('Control+a', { target: sel });
  await app.fill(sel, value, { note: `${label} ${value}` });
}

test('Set item Min. and Max. Quantity in Modify Item > Advance Info > Quantity',
  { tag: ['@TC_CPUR_186', '@p2', '@masters', '@reorder'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_186', createsData: true });
  const item = os.freshName('QA_MinMax186');
  let created = false;
  let before: Record<string, string> = {};

  try {
    await test.step(`Precondition: item ${item} exists (made by the script)`, async () => {
      await app.useCompany('QA Billing General');
      await itemList(app, item);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
      await app.fill('#txtProduct', item, { note: `Product ${item}` });
      await pickOption(app, '#unit', 'PCS', 'PCS');
      await pickOption(app, '#hsn', '12345678', '12345678');
      await pickOption(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
      await app.click('#txtcompName');
      await app.fill('#txtcompName', 'Others', { note: 'Company Others' });
      await app.waitText('Select Agency');
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true });
      await app.sleep(2);
      await app.press('F10', { note: 'F10 Save' });
      await app.waitText('Record Saved Successfully');
      created = true;
      await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Do you want to add item Opening', note: 'No opening stock' });
      await app.sleep(2);
    });

    await test.step("1-2. Open Master > Inventory Master > Item ('Items' window); search the item and click its Edit icon ('Modify Item' window opens)", async () => {
      await openModify(app, item);
      before = await readFields(app);
      await app.note(`fields before: ${JSON.stringify(before)}`);
    });

    await test.step("3. Click 'Advance Info' and go to the 'Quantity' section", async () => {
      await advanceQuantity(app);
    });

    await test.step("4-5. In 'Min. Quantity' type 10; in 'Max. Quantity' type 50", async () => {
      await typeNumber(app, MIN, 10, 'Min. Quantity');
      await typeNumber(app, MAX, 50, 'Max. Quantity');
      await app.press('Tab', { target: MAX });
      await app.sleep(1);
    });

    await test.step("6. Click 'Update'", async () => {
      const mark = (await getToasts(app.page)).length;
      await app.click('xpath=//button[contains(normalize-space(.),"Update")]', { note: 'Update' });
      await app.sleep(3);
      const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
      await app.note(`Update: ${said}`);
      if (!app.failed) {
        expect(said, 'Update shows a success message').toMatch(/success/i);
        expect(said, 'no error').not.toMatch(/error|invalid|failed/i);
      }
      await app.assertNotVisible('xpath=//*[normalize-space(text())="Modify Item"]', { note: 'the form closed' });
    });

    await test.step('7-8. Search the item again and click Edit; open Advance Info > Quantity and read both fields', async () => {
      await openModify(app, item);
      const after = await readFields(app);
      await advanceQuantity(app);
      const min = await app.readValue(MIN, 'min');
      const max = await app.readValue(MAX, 'max');
      await app.screenshot('TC_CPUR_186');
      if (!app.failed) {
        expect(os.num(min), 'on reopen Min. Quantity = 10').toBe(10);
        expect(os.num(max), 'on reopen Max. Quantity = 50').toBe(50);
        expect(after, 'no other item field has changed').toEqual(before);
      }
      await app.press('Escape', { note: 'Close without changes' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
    });
  } finally {
    await app.cleanup(async () => {
      if (created) {
        await itemList(app, item);
        await app.click(`xpath=${itemRow(item)}//div[@col-id="Product"]`, { note: `Select ${item}` });
        await app.click(`xpath=${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${item}` });
        await app.waitText('Are you sure you want to delete the selected Record?');
        await app.click('#btnYes', { insideModal: true });
        await app.sleep(3);
      }
      await os.home(app);
    });
  }
});
