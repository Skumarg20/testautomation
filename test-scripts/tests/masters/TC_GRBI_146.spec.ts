// TC_GRBI_146: 'Set default purchase & sales unit?' = Yes shows Default Purchase Unit and Default Sale Unit selectors   (P3; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it SET 'Multi Unit Required In Sale' (one-way), never set the
// two selectors and never saved / reopened the item (expected 1: saved values BOX / PCS reload).
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; QA Grocery baseline Yes). 'Set default purchase &
// sales unit?' (2324, QA baseline Yes) = Yes with ensureSetting, No in step 7; the fixture puts the original value back.
// Screens / selectors (old AI script from the form fields DefaultPurchaseUnitLinkId / DefaultSaleUnitLinkid; never run):
// #DefaultPurchaseUnitLinkId, #DefaultSaleUnitLinkid in the 'Multi Unit' window; grid col-ids unitName / quantity.
// Test data the script makes itself: the test item QA_Itm_GRBI_146_<ddHHmmss> with PCS and BOX (12), HSN / tax category /
// company as lib/testData.ensureItem; deleted at the end.
// Destructive: saves one item in QA Grocery (deleted in the clean-up).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Grocery';
const SETTING = 'Set default purchase & sales unit?';
const MU = '//ngb-modal-window[.//div[@row-index="0"][contains(normalize-space(.),"PCS")]]';
const cellX = (row: number, col: string) => `${MU}//div[@row-index="${row}"]//div[@col-id="${col}"]`;
const DEF_PUR = '#DefaultPurchaseUnitLinkId';
const DEF_SALE = '#DefaultSaleUnitLinkid';
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

async function typeCell(app: App, row: number, col: string, value: string | number): Promise<void> {
  await app.dblclick(`xpath=${cellX(row, col)}`, { note: `Row ${row + 1} ${col}` });
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill(`xpath=${cellX(row, col)}//input`, value, { note: `Row ${row + 1} ${col} = ${value}` });
  await app.press('Enter');
  await app.sleep(1.5);
}

/** The option shown in a select (or the value of a box). */
const shown = async (app: App, css: string) => app.failed ? '' : app.page.locator(css).first().evaluate((e) => (e.tagName === 'SELECT'
  ? ((e as HTMLSelectElement).options[(e as HTMLSelectElement).selectedIndex]?.text || '') : (e as HTMLInputElement).value).trim()).catch(() => '');

async function openMultiUnit(app: App): Promise<void> {
  await app.clickText('Multi Unit', { exact: false, note: 'Multi Unit button' });
  await app.sleep(2);
  await app.assertVisible(`xpath=${MU}`, { note: 'the multi unit window is open with PCS on row 1' });
}

/** Item List -> the test item -> F3 Modify Item. */
async function modify(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input#searchItems', item, { note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`${itemRow(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
  await app.press('F3', { note: 'Modify (F3)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

async function closeAll(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Close' });
  await app.sleep(1);
  await app.press('Escape', { optional: true, note: 'Close the item' });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
  await app.sleep(2);
}

test("'Set default purchase & sales unit?' = Yes shows Default Purchase Unit and Default Sale Unit selectors",
  { tag: ['@TC_GRBI_146', '@p3', '@masters', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_146', createsData: true });
  const item = os.freshName('QA_Itm_GRBI_146');
  let saved = false;

  try {
    await test.step('1. Open Master > Inventory Master > Item and click Create (or open the test item in Modify)', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      await app.ensureSetting(`${SETTING} = Yes`, { note: 'precondition 2324 = Yes' });
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.press('F2', { note: 'Create' });
      await app.waitText('Create Item');
      await app.sleep(3);
    });

    await test.step('2. Type Item Name, select Unit 1st = PCS', async () => {
      const code = app.page.locator('#txtItemCode');
      if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
        await app.fill('#txtItemCode', item.slice(-20), { note: 'Item Code' });
      }
      await app.fill('#txtProduct', item, { note: `Item Name ${item}` });
      await app.click('#unit', { note: 'Unit 1st' });
      await app.sleep(1);
      for (const k of 'PCS') await app.press(k);
      await app.sleep(2);
      await app.press('Enter');
      await app.sleep(1);
      await app.assertValue('#unit', 'PCS', { note: 'Unit 1st = PCS' });
      // the other mandatory fields (as lib/testData.ensureItem), so the item can be saved in step 5
      await app.click('#hsn', { note: 'HSN/SAC' });
      await app.press('Space', { note: 'HSN list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take the first HSN' });
      await app.sleep(1.5);
      await app.press('Space', { note: 'Tax Category list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take a tax category' });
      await app.sleep(1.5);
      await app.click('#txtcompName', { note: 'Company' });
      await app.press('Space');
      await app.waitText('Select Agency');
      await app.sleep(1.5);
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
      await app.press('Enter');
      await app.sleep(1.5);
      await app.assertValue('#txtcompName', 'Others');
    });

    await test.step('3. Open Multi Unit (Multi Unit button on the item form)', async () => {
      await openMultiUnit(app);
      await typeCell(app, 1, 'unitName', 'BOX');      // test item with PCS and BOX (12)
      await typeCell(app, 1, 'quantity', 12);
      await app.assertVisible(DEF_PUR, { note: 'Default Purchase Unit selector is visible' });
      await app.assertVisible(DEF_SALE, { note: 'Default Sale Unit selector is visible' });
    });

    await test.step('4. Set Default Purchase Unit = BOX, Default Sale Unit = PCS', async () => {
      await app.select(DEF_PUR, 'BOX', { note: 'Default Purchase Unit = BOX' });
      await app.select(DEF_SALE, 'PCS', { note: 'Default Sale Unit = PCS' });
      await app.screenshot('TC_GRBI_146_set');
      expect(await shown(app, DEF_PUR), 'Default Purchase Unit = BOX').toBe('BOX');
      expect(await shown(app, DEF_SALE), 'Default Sale Unit = PCS').toBe('PCS');
    });

    await test.step('5. Close Multi Unit and save the item with F10 / End', async () => {
      await app.click(`xpath=(${MU}//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save") or contains(normalize-space(),"Close")])[last()]`,
        { insideModal: true, note: 'Close Multi Unit (keeps the rows)' });
      await app.sleep(1.5);
      saved = true;                                   // clean-up looks for it either way (every step optional)
      await app.click('xpath=//button[contains(normalize-space(.),"Save")][not(ancestor::ngb-modal-window)]', { note: 'F10 / End Save' });
      await app.waitText('Do you want to add item Opening', { note: 'item saved: opening stock question' });
      await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
      await app.sleep(3);
    });

    await test.step('6. Reopen the item in Modify > Multi Unit and read both selectors', async () => {
      await modify(app, item);
      await openMultiUnit(app);
      await app.screenshot('TC_GRBI_146_reloaded');
      await app.assertVisible(DEF_PUR, { note: 'Default Purchase Unit selector is visible' });
      await app.assertVisible(DEF_SALE, { note: 'Default Sale Unit selector is visible' });
      expect(await shown(app, DEF_PUR), 'saved Default Purchase Unit BOX reloads').toBe('BOX');
      expect(await shown(app, DEF_SALE), 'saved Default Sale Unit PCS reloads').toBe('PCS');
      await closeAll(app);
    });

    await test.step('7. Set 2324 = No in Dashboard > Settings icon > Control Room > Configure and reopen Multi Unit', async () => {
      await app.setSetting(`${SETTING} = No`);
      await app.assertSetting(`${SETTING} = No`);
      await modify(app, item);
      await openMultiUnit(app);
      await app.screenshot('TC_GRBI_146_no');
      await app.assertNotVisible(DEF_PUR, { note: 'With 2324 = No the Default Purchase Unit selector is hidden' });
      await app.assertNotVisible(DEF_SALE, { note: 'With 2324 = No the Default Sale Unit selector is hidden' });
      await closeAll(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeAll(app);
      if (saved) {
        await os.home(app);
        await app.press('Alt+i', { optional: true });
        await app.sleep(2);
        await app.fill('input#searchItems', item, { optional: true });
        await app.sleep(3);
        await app.click(itemRow(item), { optional: true });
        await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Clean-up: delete the test item' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
