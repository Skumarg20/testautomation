// TC_GRBI_308: Item row without Offer Type is rejected with the Offer type required message   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word);
//   tracker 'MargBooks_QA_Tracker_Date_Wise.xlsx' sheet 'Testing Team' row 539 (Priyanka: 'Tested by anuj sir').
// Test data the script makes itself: a scheme name QA_Sch_308_<time> (not saved); QA_Item_GST12 only when it is missing.
// Data notes: company QA Grocery (the case's YAML use_company / the sheet); Sales Promotions = Yes is set (No in the QA
//   baseline; the fixture puts it back).
// When the message comes (code KB 30-Dec-2026, createscheme.component.ts): AlertMsg.OfferTypeRequired, text
//   'Offer type required.' (KB doc user-tds-ims-loyalty-scheme.md 6.2), is raised by validateBeforeNavigation (:2121,
//   colId offertype) when the user moves on from the blank Offer Type cell (Tab / arrow key); Save (saveData :1652-1770)
//   keeps only complete rows and otherwise says 'Please enter the required details!'. So the script Tabs out of the blank
//   Offer Type (the warning is read there), then Saves (the scheme must not be saved). The full text is recorded.
//   Baseline run 30-Dec (runs/base): the draft read the open Offer Type editor as text (all its options) and stopped.
// Destructive: no (the clean-up deletes the scheme if a save went through).
// Written 16-Dec-2026 from the sheet steps; reworked 30-Dec-2026 by tracker agent F3 (helpers in lib/trackerF3Steps.ts).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
import * as f3 from '../../lib/trackerF3Steps';
import { pageNow } from '../../lib/safety';

const COMPANY = 'QA Grocery';
const ITEM = 'QA_Item_GST12';

test("Scheme row without Offer Type → Create Scheme Item - Free/Discount, criteria Item → applicability today → row 1 QA_Item_GST12, Basis =, From Qty 3, Unit PCS, Offer Type blank (Tab) → Save → warning 'Offer type required.' (full text recorded) → not saved",
  { tag: ['@TC_GRBI_308', '@p3', '@masters', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_308', createsData: false });
  const sch = os.freshName('QA_Sch_308');
  let onTab = '';
  let inRow = '';
  let onSave = '';
  try {
    await test.step('Precondition: company QA Grocery; Control Room > Sales Promotions = Yes; a QA item (QA_Item_GST12)', async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Sales Promotions = Yes');   // No in the QA baseline: the fixture puts it back after the test
      await ensureItem(app, ITEM);                      // created only when it is missing (lib/testData.ts)
    });
    await test.step('1. Open Master > Sales Promotions', async () => {
      await f3.openSchemes(app);
    });
    await test.step('2. Press F2 (or click Create); the Create scheme screen opens', async () => {
      await f3.newScheme(app);
    });
    await test.step('3-4. Scheme Name: a test name; Scheme Type: Item - Free/Discount; Selection Criteria: Item', async () => {
      await f3.header(app, sch, 'Item - Free/Discount', 'Item');
    });
    await test.step('5. In the applicability grid enter From date / To date = today and From / To time 00:00 - 23:59', async () => {
      await f3.applicability(app);
    });
    await test.step('6. Click Go To Grid; focus moves to the scheme detail grid (the item list opens)', async () => {
      await f3.gridItem(app, ITEM);
    });
    await test.step("7. Row 1: item, Basis '=', From Qty 3, Unit PCS, Offer Type blank", async () => {
      const t7 = await pageNow(app.page);
      await f3.cellPick(app, 'basis', '=', "Basis '='");
      await f3.cellText(app, 'fromquantity', 3, 'From Qty 3');
      await f3.cellPick(app, 'unit', 'PCS', 'Unit PCS');
      onTab = await f3.tabFromBlank(app, 'offertype', 'Offer Type');
      inRow = (await f3.toastsSince(app, t7)).join(' | ');
      const offer = await f3.cellValue(app, 'offertype');
      await app.note(`Row 1 Basis '${await f3.cellValue(app, 'basis')}', From Qty '${await f3.cellValue(app, 'fromquantity')}', Unit '${await f3.cellValue(app, 'unit')}', Offer Type '${offer}'`);
      if (!app.failed) expect(offer, 'Offer Type is left blank').toMatch(f3.BLANK);
    });
    await test.step('8. Click Save', async () => {
      onSave = await f3.saveAndRead(app);
    });
    await test.step('9. Read the warning', async () => {
      await app.screenshot('TC_GRBI_308_warning');
      await app.note(`Warning on leaving the blank Offer Type: '${onTab}'; all messages while row 1 was filled: '${inRow}'; on Save: '${onSave}'`);
      if (app.failed) return;
      const full = `${inRow} | ${onSave}`.split(' | ').find((m) => /Offer type required/i.test(m)) ?? '';
      await app.note(`Full text of the Offer Type warning: '${full}'`);
      expect(`${inRow} | ${onSave}`, "a warning starting 'Offer type required'").toMatch(/Offer type required/i);
      expect(onSave, 'Save is refused').not.toMatch(/saved successfully/i);
    });
    await test.step('10. Esc without saving', async () => {
      await f3.leaveScheme(app);
      const n = await f3.listed(app, sch);
      if (!app.failed) expect(n, 'the scheme is not saved and is not in the Sales Promotions list').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await f3.deleteScheme(app, sch);
    });
  }
});
