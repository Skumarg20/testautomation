// TC_CPUR_185: 'Item Opening' = No skips the opening question when creating an item   (P3; QA GST Billing General)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it changed the setting through the quick API path instead of
// the Control Room screen the sheet describes, typed the tax category key by key and did not check the control case.
// Test data the script makes itself (fresh names): QA_NoOpening_<ddHHmmss> (the sheet's QA_NoOpening_<ddmm>) and, for the
// sheet's control result (expected 3), QA_YesOpening_<ddHHmmss>; both are deleted at the end.
// Selectors: Control Room screen through lib/crUi (gear > Configure > search > select#ddl4334 > Esc > 'Save Changes ?' Save >
// refresh alert OK, FE_CR_*, live 14-Dec-2026); Create Item lookups picked from their suggestion list (masters/TC_MSTR_005,
// passed); Item List row Delete (masters/TC_CMAS_063).
// Data note: HSN/SAC is filled too: it is a red * field in every QA trade (Control Room 'HSN/SAC Required?' = Yes).
// Settings: 'Item Opening' is set to No and back to Yes on the screen (step 9); the fixture also puts it back on failure.
// Destructive: creates two items (deleted at the end) and changes 'Item Opening' (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';
import { getToasts } from '../../lib/safety';

const ITEM_OPENING = 'select#ddl4334';
const SEARCH = 'input[placeholder="Search here.."]';
const QUESTION = /do you want to add item opening/i;
const itemRow = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]`;

const pickOption = async (app: App, box: string, typed: string, option: string) => {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()="${option}"]`, { note: `Pick ${option}` });
  await app.sleep(1);
};
const screenText = (app: App) => app.page.evaluate(() => document.body.innerText || '').catch(() => '');

/** Control Room screen: search 'Item Opening', set it to `value`, Esc > Save > OK (steps 1-4 / 9). */
async function itemOpening(app: App, value: 'Yes' | 'No'): Promise<void> {
  await ui.openControlRoom(app);
  await ui.search(app, 'Item Opening');
  await app.select(ITEM_OPENING, value, { note: `Item Opening = ${value}` });
  await app.sleep(1);
  ui.changedInUi(app, 'Item Opening', value);
  await ui.escSave(app);
}

/** Item List > Create: Item Name, Unit PCS, HSN/SAC, GST 12%, Company Others. */
async function createForm(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: "'+' (Create)" });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', name, { note: `Item Name ${name}` });
  await pickOption(app, '#unit', 'PCS', 'PCS');
  await pickOption(app, '#hsn', '12345678', '12345678');
  await pickOption(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.fill('#txtcompName', 'Others', { note: 'Company Others' });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true });
  await app.sleep(2);
}

async function deleteItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill(SEARCH, name);
  await app.sleep(3);
  if (!(await app.page.locator(`xpath=${itemRow(name)}`).count())) return;
  await app.click(`xpath=${itemRow(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.click(`xpath=${itemRow(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
}

test("'Item Opening' = No skips the opening question when creating an item",
  { tag: ['@TC_CPUR_185', '@p3', '@masters', '@item-opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_185', createsData: true });
  const item = os.freshName('QA_NoOpening');
  const control = os.freshName('QA_YesOpening');
  let mark = 0;

  try {
    await test.step("1. On the Dashboard click the Settings icon; at 'Control Room' click 'Configure'", async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Item Opening = Yes');   // precondition (crawled value): the baseline put back at the end
      await ui.openControlRoom(app);
    });

    await test.step("2. In the Control Room search box type 'Item Opening'", async () => {
      await ui.search(app, 'Item Opening');
      if (!app.failed) expect(await ui.shown(app.page, ITEM_OPENING), "'Item Opening' is Yes now").toBe('Yes');
    });

    await test.step("3. Set 'Item Opening' = No", async () => {
      await app.select(ITEM_OPENING, 'No', { note: 'Item Opening = No' });
      await app.sleep(1);
      ui.changedInUi(app, 'Item Opening', 'No');
    });

    await test.step("4. Press Esc; at 'Save Changes ?' click 'Save'; at the 'page needs to refresh' alert click 'Ok'", async () => {
      await ui.escSave(app, 'TC_CPUR_185_cr_saved');
    });

    await test.step("5-6. Open Master > Inventory Master > Item and click '+' (Create); fill only the mandatory (red *) fields: Item Name 'QA_NoOpening_<ddmm>', Unit PCS, GST 12%", async () => {
      await createForm(app, item);
      await app.assertValue('#taxxCategory', 'GST Sale - 12%');
    });

    await test.step("7. Click 'Save'", async () => {
      mark = (await getToasts(app.page)).length;
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save' });
    });

    await test.step('8. Watch the screen for 2-3 seconds after the save message', async () => {
      await app.waitText('Record Saved Successfully', { note: 'the item saves (success message)' });
      let asked = false;
      let openingScreen = false;
      for (let t = 0; t < 3000 && !app.failed; t += 250) {
        const txt = await screenText(app);
        asked = asked || QUESTION.test(txt);
        openingScreen = openingScreen || /Opening Qty/i.test(txt);
        await app.page.waitForTimeout(250);
      }
      await app.screenshot('TC_CPUR_185_after_save');
      await app.note(`messages after the save: ${(await getToasts(app.page)).slice(mark).map((x) => String(x.t ?? '')).join(' | ')}`);
      if (!app.failed) {
        expect(asked, "the alert 'Do you want to add item opening' does NOT appear").toBe(false);
        expect(openingScreen, 'no opening stock screen opens').toBe(false);
      }
      await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Do you want to add item', note: 'Safety: close the question if it came anyway' });
      await os.home(app);
      await app.press('Alt+i');
      await app.waitText('Item List');
      await app.sleep(2);
      await app.fill(SEARCH, item, { note: `Search ${item}` });
      await app.sleep(3);
      await app.assertVisible(`xpath=${itemRow(item)}`, { note: 'the item appears in the Items list' });
    });

    await test.step("9. At the end set 'Item Opening' back to Yes (same Control Room steps)", async () => {
      await itemOpening(app, 'Yes');
      // Expected 3 (control): with 'Item Opening' = Yes the same Save shows the question; Yes opens the opening entry
      await createForm(app, control);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save (control item)' });
      await app.waitText('Do you want to add item Opening', { note: "control: 'Do you want to add item opening' shows" });
      await app.click('#btnYes', { insideModal: true, note: 'Yes: open the opening entry' });
      await app.sleep(3);
      const txt = await screenText(app);
      await app.screenshot('TC_CPUR_185_control');
      if (!app.failed) expect(txt, 'Yes opens the opening stock entry (batch / pcs / rate)').toMatch(/Opening Qty|Batch|Opening Stock/i);
      await app.press('Escape', { note: 'Close the opening entry without saving' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteItem(app, item);
      await deleteItem(app, control);
      await os.home(app);
    });
  }
});
