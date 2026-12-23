// TC_GRBI_144: Item multi unit: purchase rate above sale rate on a unit row is refused   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it SET 'Multi Unit Required In Sale' (one-way).
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; QA Grocery baseline Yes). 'Set Unitwise
// Sales/Purchase rate?' (2323, baseline No) = Yes is set with ensureSetting and put back by the fixture.
// Screens / selectors (old AI script, ItemMultiUnitComponent; never run): 'Multi Unit' window, grid col-ids unitName /
// quantity; the Sale Rate and Pur. Rate columns are found by their header text (col-ids never read).
// QUESTION: the on-screen text of AlertMsg.purchaseRate was never read; asserted with a regex (purchase / pur. rate).
// Test data: the item name QA_Itm_GRBI_144_<ddHHmmss> (the item is never saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Grocery';
const MU = '//ngb-modal-window[.//div[@row-index="0"][contains(normalize-space(.),"PCS")]]';
const cellX = (row: number, col: string) => `${MU}//div[@row-index="${row}"]//div[@col-id="${col}"]`;
const WARN = /(purchase|pur\.?)\s*rate/i;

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

/** col-id of the multi unit grid column whose header matches `re`. */
async function colOf(app: App, re: RegExp): Promise<string> {
  if (app.failed) return '';
  const heads = await app.page.locator(`xpath=${MU}//div[contains(@class,"ag-header-cell")][@col-id]`).evaluateAll((hs) =>
    hs.map((h) => [h.getAttribute('col-id') || '', ((h as HTMLElement).innerText || '').trim()]));
  const hit = heads.find(([, t]) => re.test(t));
  expect(hit, `the multi unit grid has a column ${re} (headers: ${JSON.stringify(heads.map((h) => h[1]))})`).toBeTruthy();
  return hit ? hit[0] : '';
}

async function typeCell(app: App, row: number, col: string, value: string | number): Promise<void> {
  const open = !app.failed && (await app.page.locator(`xpath=${cellX(row, col)}//input`).count()) > 0;
  if (!open) {
    await app.dblclick(`xpath=${cellX(row, col)}`, { note: `Row ${row + 1} ${col}` });
    await app.sleep(0.5);
  }
  await app.press('Control+a');
  await app.fill(`xpath=${cellX(row, col)}//input`, value, { note: `Row ${row + 1} ${col} = ${value}` });
  await app.press('Enter');
  await app.sleep(1.5);
}

async function typeAndRead(app: App, row: number, col: string, value: number): Promise<string> {
  const mark = (await getToasts(app.page)).length;
  const before = await app.page.locator('ngb-modal-window:visible').count();
  await typeCell(app, row, col, value);
  const t = (await getToasts(app.page)).slice(mark).map((x) => String(x.t ?? '')).filter(Boolean);
  const w = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).slice(before);
  const said = [...t, ...w.map((x) => x.replace(/\s+/g, ' ').trim())].join(' | ');
  await app.note(`Row ${row + 1} ${col} ${value}: ${said || '(no warning)'}`);
  await app.click('#btnOk', { optional: true, insideModal: true, note: 'OK on the warning (when shown)' });
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Alert' });
  await app.sleep(1);
  return said;
}

const shownIn = async (app: App, row: number, col: string) =>
  app.failed ? '' : ((await app.page.locator(`xpath=${cellX(row, col)}`).first().innerText().catch(() => '')) || '').trim();

test('Item multi unit: purchase rate above sale rate on a unit row is refused',
  { tag: ['@TC_GRBI_144', '@p2', '@masters', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_144', createsData: false });
  const item = os.freshName('QA_Itm_GRBI_144');
  let sale = '';
  let pRate = '';

  try {
    await test.step('1. Open Master > Inventory Master > Item and click Create (or open the test item in Modify)', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      await app.ensureSetting('Set Unitwise Sales/Purchase rate? = Yes', { note: 'precondition 2323 = Yes (put back by the fixture)' });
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
      sale = await colOf(app, /^sale\s*rate/i);
      pRate = await colOf(app, /^pur(\.|chase)?\s*rate/i);
    });

    await test.step('4. Row 2: BOX quantity 12', async () => {
      await typeCell(app, 1, 'unitName', 'BOX');
      await typeCell(app, 1, 'quantity', 12);
    });

    await test.step('5. Sale Rate 550', async () => {
      const said = await typeAndRead(app, 1, sale, 550);
      expect(said, 'Sale Rate 550 is taken without a warning').not.toMatch(WARN);
    });

    await test.step('6. Pur. Rate 600, Enter; read the warning', async () => {
      const said = await typeAndRead(app, 1, pRate, 600);
      await app.screenshot('TC_GRBI_144_600');
      expect(said, 'Pur. Rate 600 > Sale Rate 550 gives warning AlertMsg.purchaseRate').toMatch(WARN);
      expect(os.num(await shownIn(app, 1, pRate)), 'Pur. Rate 600 is not accepted').not.toBe(600);
    });

    await test.step('7. Change Pur. Rate to 500, Enter', async () => {
      const said = await typeAndRead(app, 1, pRate, 500);
      await app.screenshot('TC_GRBI_144_500');
      expect(said, 'Pur. Rate 500 gives no warning').not.toMatch(WARN);
      expect(os.num(await shownIn(app, 1, pRate)), 'Pur. Rate 500 is accepted').toBe(500);
      expect(os.num(await shownIn(app, 1, sale)), 'Sale Rate stays 550').toBe(550);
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
