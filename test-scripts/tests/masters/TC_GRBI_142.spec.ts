// TC_GRBI_142: Item multi unit: conversion quantity 0 is refused   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it SET 'Multi Unit Required In Sale' (one-way) and put it to
// No in its clean-up, and never read the warning.
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; QA Grocery baseline Yes).
// Screens / selectors (old AI script, ItemMultiUnitComponent; never run): Create Item -> 'Multi Unit' -> grid col-ids
// unitName / quantity.
// QUESTION: the on-screen text of AlertMsg.saleBillQty was never read (sheet: 'quantity must be greater than zero'); the
// warning is asserted with a regex of the sheet's words (quantity / qty + greater / zero).
// Test data: the item name QA_Itm_GRBI_142_<ddHHmmss> (the item is never saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Grocery';
const MU = '//ngb-modal-window[.//div[@row-index="0"][contains(normalize-space(.),"PCS")]]';
const cellX = (row: number, col: string) => `${MU}//div[@row-index="${row}"]//div[@col-id="${col}"]`;
const WARN = /((qty|quantity)[^|]*(greater|zero|more than 0|> ?0))|((greater|zero)[^|]*(qty|quantity))/i;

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

async function typeCell(app: App, row: number, col: string, value: string | number): Promise<void> {
  await app.dblclick(`xpath=${cellX(row, col)}`, { note: `Row ${row + 1} ${col}` });
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill(`xpath=${cellX(row, col)}//input`, value, { note: `Row ${row + 1} ${col} = ${value}` });
  await app.press('Enter');
  await app.sleep(1.5);
}

/** Toasts since `mark` and the text of every window opened after the multi unit window (the warning). */
async function warnings(app: App, mark: number, windowsBefore: number): Promise<string> {
  const t = (await getToasts(app.page)).slice(mark).map((x) => String(x.t ?? '')).filter(Boolean);
  const w = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).slice(windowsBefore);
  return [...t, ...w.map((x) => x.replace(/\s+/g, ' ').trim())].join(' | ');
}

test('Item multi unit: conversion quantity 0 is refused',
  { tag: ['@TC_GRBI_142', '@p2', '@masters', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_142', createsData: false });
  const item = os.freshName('QA_Itm_GRBI_142');

  try {
    await test.step('1. Open Master > Inventory Master > Item and click Create (or open the test item in Modify)', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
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

    let said = '';
    await test.step('4. Row 2: Unit BOX, Quantity 0, Enter', async () => {
      await typeCell(app, 1, 'unitName', 'BOX');
      const mark = (await getToasts(app.page)).length;
      const before = await app.page.locator('ngb-modal-window:visible').count();
      await typeCell(app, 1, 'quantity', 0);
      said = await warnings(app, mark, before);
    });

    await test.step('5. Read the warning', async () => {
      await app.note(`Warning: ${said || '(none)'}`);
      await app.screenshot('TC_GRBI_142');
      expect(said, 'warning AlertMsg.saleBillQty (quantity must be greater than zero)').toMatch(WARN);
      await app.click('#btnOk', { optional: true, insideModal: true, note: 'OK on the warning' });
      await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Alert' });
      await app.sleep(1);
      const editing = !app.failed && (await app.page.locator(`xpath=${cellX(1, 'quantity')}//input`).count()) > 0;
      const shown = app.failed ? '' : ((await app.page.locator(`xpath=${cellX(1, 'quantity')}`).first().innerText().catch(() => '')) || '').trim();
      expect(editing, 'the Quantity cell stays in edit').toBe(true);
      expect(shown === '0' || shown === '0.00', '0 is not accepted as the conversion quantity').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.sleep(1);
      await app.press('Escape', { optional: true });
      await app.sleep(1);
      await app.click('#btnYes', { optional: true, insideModal: true });
      await os.home(app);
    });
  }
});
