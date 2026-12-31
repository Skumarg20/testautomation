// TC_GRBI_145: 'Set Unitwise Sales/Purchase rate?' = No hides Pur. Rate and Sale Rate columns in item multi unit   (P3; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word);
//   tracker 'MargBooks_QA_Tracker_Date_Wise.xlsx' sheet 'Testing Team' row 529 (Priyanka: 'case not clear').
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; QA Grocery baseline Yes). 'No. of unit required ?'
//   (2321, QA baseline 2; Control Room text box #txt601) is set to 3 by lib/trackerF3Steps.unitCount and put back by
//   putBackUnits at the end (the settings journal cannot set a text box): with 2 units the item form shows Unit-2 + Conversion and has no Multi Unit window
//   (live 30-Dec, probe F3_p1; code: the window is the more-than-2-units editor, see lib/trackerF3Steps.ts). 'Set
//   Unitwise Sales/Purchase rate?' (2323): No first (QA baseline), then Yes in step 5. The fixture puts the other values back.
// Code (code KB 30-Dec-2026, ItemMultiUnitComponent multiunit.component.ts:132-143): 2323 = T shows the Pur. Rate /
//   Sale Rate columns of the Multi Unit grid. Live 30-Dec (runs/F3_7): the grid draws no header texts, so a column is
//   matched by its heading or its col-id (2323 = No: 1, FromUnitLinkId, 4, Quantity, ToUnitLinkId).
// Test data: the item name QA_Itm_GRBI_145_<ddHHmmss> (never saved).
// Baseline run 30-Dec (runs/base): 'Multi Unit button' not found (QA Grocery has 2 units: no such button).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; reworked 30-Dec-2026 by tracker agent F3 (helpers in lib/trackerF3Steps.ts).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as f3 from '../../lib/trackerF3Steps';

const CO = 'QA Grocery';
const SETTING = 'Set Unitwise Sales/Purchase rate?';
// a rate column by its heading or, as the grid shows no headings (live 30-Dec), by its col-id
const PUR = /pur(\.|chase)?\s*rate|purchaserate|purrate/i;
const SALE = /sale\s*rate|salerate/i;

/** Create Item -> PCS -> Multi Unit; returns '<col-id> <heading>' of every grid column. */
async function multiUnitHeads(app: App, item: string): Promise<string[]> {
  await f3.newItemForm(app, item);
  await f3.openItemMultiUnit(app);
  const heads = (await f3.muColumns(app)).map(([c, t]) => `${c} ${t}`.trim());
  await f3.muDump(app, 'Multi Unit window');
  return heads;
}

test("Unit-wise rate setting and Multi Unit columns → QA Grocery, 'No. of unit required ?' 3 → 'Set Unitwise Sales/Purchase rate?' No → Create Item, Unit 1st PCS → Multi Unit → no Pur. Rate / Sale Rate columns → setting Yes → Multi Unit again → Pur. Rate and Sale Rate columns shown",
  { tag: ['@TC_GRBI_145', '@p3', '@masters', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_145', createsData: false });
  const item = os.freshName('QA_Itm_GRBI_145');
  let heads: string[] = [];
  let unitsOrig = '';

  try {
    await test.step('1. Open Master > Inventory Master > Item and click Create (or open the test item in Modify)', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      unitsOrig = await f3.unitCount(app);   // setup: more than 2 units, so the item form has the Multi Unit window
      expect(await f3.unitCount(app, '3'), `setup: Control Room '${f3.UNIT_COUNT}' = 3`).toBe('3');
      await app.ensureSetting(`${SETTING} = No`, { note: 'precondition 2323 = No (stored default)' });
      await os.home(app);
    });

    await test.step('2-3. Type Item Name, select Unit 1st = PCS; open Multi Unit', async () => {
      heads = await multiUnitHeads(app, item);
    });

    await test.step('4. Read the column headers of the multi unit grid', async () => {
      await app.screenshot('TC_GRBI_145_no');
      if (!app.failed) {
        expect(heads.length, 'the Multi Unit grid has columns').toBeGreaterThan(0);
        expect(heads.filter((h) => PUR.test(h)), '2323 = No: no Pur. Rate column').toEqual([]);
        expect(heads.filter((h) => SALE.test(h)), '2323 = No: no Sale Rate column').toEqual([]);
      }
    });

    await test.step('5. Close; in Dashboard > Settings icon > Control Room > Configure set 2323 = Yes, Save', async () => {
      await f3.closeItemForm(app);
      await app.setSetting(`${SETTING} = Yes`);
      await app.assertSetting(`${SETTING} = Yes`);
    });

    await test.step('6. Reopen Item > Multi Unit and read the headers', async () => {
      heads = await multiUnitHeads(app, item);
      await app.screenshot('TC_GRBI_145_yes');
      if (!app.failed) {
        expect(heads.some((h) => PUR.test(h)), '2323 = Yes: the Pur. Rate column appears').toBe(true);
        expect(heads.some((h) => SALE.test(h)), '2323 = Yes: the Sale Rate column appears').toBe(true);
      }
      await f3.closeItemForm(app);
    });
  } finally {
    await app.cleanup(async () => {
      await f3.closeItemForm(app);
    });
    await f3.putBackUnits(app, unitsOrig);   // not in the settings journal: put back here, pass or fail
  }
});
