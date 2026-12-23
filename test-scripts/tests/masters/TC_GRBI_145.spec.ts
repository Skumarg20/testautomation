// TC_GRBI_145: 'Set Unitwise Sales/Purchase rate?' = No hides Pur. Rate and Sale Rate columns in item multi unit   (P3; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it SET 'Multi Unit Required In Sale' (one-way) and its 'Yes'
// check looked for any header containing 'Rate'.
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; QA Grocery baseline Yes). 'Set Unitwise
// Sales/Purchase rate?' (2323): made No first (its stored default / QA baseline), then Yes in step 5; the fixture puts the
// original value back.
// Screens / selectors (old AI script, ItemMultiUnitComponent; never run): Create Item -> 'Multi Unit' window; headers read
// from the window's ag-grid header cells.
// Test data: the item name QA_Itm_GRBI_145_<ddHHmmss> (never saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Grocery';
const SETTING = 'Set Unitwise Sales/Purchase rate?';
const MU = '//ngb-modal-window[.//div[@row-index="0"][contains(normalize-space(.),"PCS")]]';
const PUR = /^pur(\.|chase)?\s*rate/i;
const SALE = /^sale\s*rate/i;

async function newItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', item, { note: `Item Name ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS', { note: 'Unit 1st = PCS' });
}

/** Create Item -> PCS -> Multi Unit; returns the grid headers. */
async function multiUnitHeaders(app: App, item: string): Promise<string[]> {
  await newItem(app, item);
  await app.clickText('Multi Unit', { exact: false, note: 'Multi Unit button' });
  await app.sleep(2);
  await app.assertVisible(`xpath=${MU}`, { note: 'the multi unit window is open with PCS on row 1' });
  if (app.failed) return [];
  const heads = (await app.page.locator(`xpath=${MU}//div[contains(@class,"ag-header-cell")]`).allInnerTexts()).map((h) => h.trim()).filter(Boolean);
  await app.note(`Multi unit headers: ${heads.join(' | ')}`);
  return heads;
}

async function closeAll(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Close Multi Unit' });
  await app.sleep(1);
  await app.press('Escape', { optional: true, note: 'Close Create Item' });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
  await app.sleep(2);
}

test("'Set Unitwise Sales/Purchase rate?' = No hides Pur. Rate and Sale Rate columns in item multi unit",
  { tag: ['@TC_GRBI_145', '@p3', '@masters', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_145', createsData: false });
  const item = os.freshName('QA_Itm_GRBI_145');
  let heads: string[] = [];

  try {
    await test.step('1. Open Master > Inventory Master > Item and click Create (or open the test item in Modify)', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      await app.ensureSetting(`${SETTING} = No`, { note: 'precondition 2323 = No (stored default)' });
      await os.home(app);
    });

    await test.step('2-3. Type Item Name, select Unit 1st = PCS; open Multi Unit (Multi Unit button on the item form)', async () => {
      heads = await multiUnitHeaders(app, item);
    });

    await test.step('4. Read the column headers of the multi unit grid', async () => {
      await app.screenshot('TC_GRBI_145_no');
      if (!app.failed) {
        expect(heads.filter((h) => PUR.test(h)), '2323 = No: no Pur. Rate column').toEqual([]);
        expect(heads.filter((h) => SALE.test(h)), '2323 = No: no Sale Rate column').toEqual([]);
      }
    });

    await test.step('5. Close; in Dashboard > Settings icon > Control Room > Configure set 2323 = Yes, Save', async () => {
      await closeAll(app);
      await app.setSetting(`${SETTING} = Yes`);
      await app.assertSetting(`${SETTING} = Yes`);
    });

    await test.step('6. Reopen Item > Multi Unit and read the headers', async () => {
      heads = await multiUnitHeaders(app, item);
      await app.screenshot('TC_GRBI_145_yes');
      if (!app.failed) {
        expect(heads.some((h) => PUR.test(h)), '2323 = Yes: the Pur. Rate column appears').toBe(true);
        expect(heads.some((h) => SALE.test(h)), '2323 = Yes: the Sale Rate column appears').toBe(true);
      }
      await closeAll(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeAll(app);
      await os.home(app);
    });
  }
});
