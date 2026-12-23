// TC_GRBI_143: Item multi unit: a row's conversion must be greater than the previous row's   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it SET 'Multi Unit Required In Sale' (one-way).
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; QA Grocery baseline Yes). 'No. of unit required ?'
// (sub-row 2321) = 3 is set with ensureSetting and put back by the fixture.
// Screens / selectors (old AI script, ItemMultiUnitComponent; never run): 'Multi Unit' window, grid col-ids unitName / quantity.
// QUESTION: the on-screen text of AlertMsg.convQty was never read; the warning is asserted with a regex of its meaning
// (conversion / quantity + greater / previous / less).
// Test data: the item name QA_Itm_GRBI_143_<ddHHmmss> (the item is never saved); unit CARTON as in the sheet.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Grocery';
const MU = '//ngb-modal-window[.//div[@row-index="0"][contains(normalize-space(.),"PCS")]]';
const cellX = (row: number, col: string) => `${MU}//div[@row-index="${row}"]//div[@col-id="${col}"]`;
const WARN = /(conv|qty|quantity)[^|]*(greater|previous|less|more)|(greater|previous|less|more)[^|]*(conv|qty|quantity)/i;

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

/** Type `value` and return the warning(s) the app gave: toasts and windows opened after the multi unit window. */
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

test("Item multi unit: a row's conversion must be greater than the previous row's",
  { tag: ['@TC_GRBI_143', '@p2', '@masters', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_143', createsData: false });
  const item = os.freshName('QA_Itm_GRBI_143');

  try {
    await test.step('1. Open Master > Inventory Master > Item and click Create (or open the test item in Modify)', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      await app.ensureSetting('No. of unit required ? = 3', { note: 'precondition: No. of unit required = 3 (put back by the fixture)' });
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

    await test.step('4. Row 2: BOX quantity 12, Enter', async () => {
      await typeCell(app, 1, 'unitName', 'BOX');
      const said = await typeAndRead(app, 1, 'quantity', 12);
      expect(said, 'row 2 quantity 12 is accepted (no warning)').not.toMatch(WARN);
    });

    await test.step('5. Row 3: CARTON quantity 12, Enter; read the warning', async () => {
      await typeCell(app, 2, 'unitName', 'CARTON');
      const said = await typeAndRead(app, 2, 'quantity', 12);
      await app.screenshot('TC_GRBI_143_12');
      expect(said, 'row 3 quantity 12 (= row 2) gives warning AlertMsg.convQty').toMatch(WARN);
    });

    await test.step('6. Change row 3 to 10, Enter; read the warning', async () => {
      const said = await typeAndRead(app, 2, 'quantity', 10);
      await app.screenshot('TC_GRBI_143_10');
      expect(said, 'row 3 quantity 10 (< row 2) gives warning AlertMsg.convQty').toMatch(WARN);
    });

    await test.step('7. Change row 3 to 144, Enter', async () => {
      const said = await typeAndRead(app, 2, 'quantity', 144);
      await app.screenshot('TC_GRBI_143_144');
      expect(said, '144 gives no warning').not.toMatch(WARN);
      const shown = app.failed ? '' : ((await app.page.locator(`xpath=${cellX(2, 'quantity')}`).first().innerText().catch(() => '')) || '').trim();
      expect(os.num(shown), '144 is accepted on row 3').toBe(144);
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
