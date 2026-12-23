// TC_GRBI_141: Item multi unit grid: row 0 is the fixed base unit and up to 'No. of unit required' rows are allowed   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it SET 'Multi Unit Required In Sale' (a one-way setting the tests
// never change) and put it 'back' to No in its clean-up.
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; the QA Grocery baseline is Yes - if it is not, the
// test fails at step 1). 'No. of unit required ?' (sub-row 2321 of Multi Unit) = 2 is set with ensureSetting and put back
// by the fixture.
// Screens / selectors (old AI script, from ItemMultiUnitComponent; never run): Create Item -> 'Multi Unit' button -> a
// window whose ag-grid has col-ids unitName / quantity; row-index 0 = base unit.
// Test data: the item name QA_Itm_GRBI_141_<ddHHmmss> (the item is never saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Grocery';
const MU = '//ngb-modal-window[.//div[@row-index="0"][contains(normalize-space(.),"PCS")]]';
const cellX = (row: number, col: string) => `${MU}//div[@row-index="${row}"]//div[@col-id="${col}"]`;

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

/** Type `value` in a cell of the multi unit grid (double-click, select all, type, Enter). */
async function typeCell(app: App, row: number, col: string, value: string | number): Promise<void> {
  await app.dblclick(`xpath=${cellX(row, col)}`, { note: `Row ${row + 1} ${col}` });
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill(`xpath=${cellX(row, col)}//input`, value, { note: `Row ${row + 1} ${col} = ${value}` });
  await app.press('Enter');
  await app.sleep(1.5);
}

const cellText = async (app: App, row: number, col: string) =>
  app.failed ? '' : ((await app.page.locator(`xpath=${cellX(row, col)}`).first().innerText().catch(() => '')) || '').trim();

test("Item multi unit grid: row 0 is the fixed base unit and up to 'No. of unit required' rows are allowed",
  { tag: ['@TC_GRBI_141', '@p2', '@masters', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_141', createsData: false });
  const item = os.freshName('QA_Itm_GRBI_141');

  try {
    await test.step('1. Open Master > Inventory Master > Item and click Create (or open the test item in Modify)', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      await app.ensureSetting('No. of unit required ? = 2', { note: 'precondition: No. of unit required = 2 (put back by the fixture)' });
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
    });

    await test.step('2. Type Item Name, select Unit 1st = PCS', async () => {
      await newItem(app, item);
    });

    await test.step('3. Open Multi Unit (Multi Unit button on the item form)', async () => {
      await app.clickText('Multi Unit', { exact: false, note: 'Multi Unit button' });
      await app.sleep(2);
      await app.assertVisible(`xpath=${MU}`, { note: 'the multi unit window is open with PCS on row 1' });
    });

    await test.step('4. Look at row 1 (base unit) and try to change it', async () => {
      expect(await cellText(app, 0, 'unitName'), 'row 1 shows PCS').toBe('PCS');
      await app.dblclick(`xpath=${cellX(0, 'unitName')}`, { note: 'Try to edit the base unit' });
      await app.sleep(0.5);
      const editor = !app.failed && (await app.page.locator(`xpath=${cellX(0, 'unitName')}//input`).count()) > 0;
      if (editor) {
        await app.press('Control+a');
        await app.fill(`xpath=${cellX(0, 'unitName')}//input`, 'BOX', { note: 'type BOX over PCS' });
        await app.press('Enter');
        await app.sleep(1.5);
        await app.click('#btnOk', { optional: true, insideModal: true });
        await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Alert' });
      }
      await app.screenshot('TC_GRBI_141_row1');
      expect(await cellText(app, 0, 'unitName'), 'row 1 still shows PCS: the base unit cannot be changed').toBe('PCS');
    });

    await test.step('5. Add row 2: BOX, quantity 12', async () => {
      await typeCell(app, 1, 'unitName', 'BOX');
      await typeCell(app, 1, 'quantity', 12);
      expect(await cellText(app, 1, 'unitName'), 'row 2 unit BOX').toBe('BOX');
      expect(os.num(await cellText(app, 1, 'quantity')), 'row 2 quantity 12').toBe(12);
    });

    await test.step('6. Try to add a 3rd row', async () => {
      await app.click(`xpath=${cellX(1, 'quantity')}`, { note: 'Row 2' });
      await app.press('ArrowDown', { note: 'down to a 3rd row' });
      await app.sleep(1);
      await app.press('Enter', { optional: true });
      await app.sleep(1);
      await app.screenshot('TC_GRBI_141_rows');
      const rows = app.failed ? 0 : await app.page.locator(`xpath=${MU}//div[contains(@class,"ag-center-cols-container")]//div[@role="row"][@row-index]`).count();
      expect(rows, 'only 2 unit rows are allowed (No. of unit required = 2)').toBeLessThanOrEqual(2);
      await app.assertNotVisible(`xpath=${MU}//div[@row-index="2"]`, { note: 'no 3rd row' });
    });

    await test.step('7. Close without saving', async () => {
      await app.press('Escape', { note: 'Close the multi unit window' });
      await app.sleep(1.5);
      await app.press('Escape', { optional: true, note: 'Close Create Item' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
      await app.sleep(2);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
