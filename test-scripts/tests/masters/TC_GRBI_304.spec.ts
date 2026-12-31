// TC_GRBI_304: Item row without Basis shows 'Basis is required.'   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word);
//   tracker 'MargBooks_QA_Tracker_Date_Wise.xlsx' sheet 'Testing Team' row 536 (Priyanka: 'Tested by Anuj Sir').
// Test data the script makes itself: a scheme name QA_Sch_304_<time> (not saved); QA_Item_GST12 only when it is missing.
// Data notes: company QA Grocery (the case's YAML use_company / the sheet); Sales Promotions = Yes is set (No in the QA
//   baseline; the fixture puts it back).
// When the message comes (code KB 30-Dec-2026, createscheme.component.ts): 'Basis is required.' is raised by
//   validateBeforeNavigation (:1997) when the user moves on from the blank Basis cell (Tab / arrow key); the move is
//   refused and the cell is put back in edit. Save (saveData :1652-1770) keeps only complete rows and, with none left,
//   says 'Please enter the required details!'. So the script fills row 1 the way a keyboard user does: it Tabs out of
//   the blank Basis (the warning is read there), fills the other cells, then Saves (the Save message is read and the
//   scheme must not be saved). The sheet reads the warning after Save: the difference is reported in the tracker status.
//   Baseline run 30-Dec (runs/base): the draft never left the Basis cell, so only 'Please Enter The Required Details!' came.
// Rule (round 2, 30-Dec-2026): only what the app says on leaving the blank cell (Tab, Enter when the cursor stays, then a
//   click on the next cell) or on Save counts. A message raised when the cursor ARRIVES in a cell does not: Enter after Basis shows 'From
//   Quantity Is Required.' even when From Qty is then filled (live runs/F3_1 TC_GRBI_307). All messages are logged.
// Destructive: no (the clean-up deletes the scheme if a save went through).
// Written 16-Dec-2026 from the sheet steps; reworked 30-Dec-2026 by tracker agent F3 (helpers in lib/trackerF3Steps.ts).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
import * as f3 from '../../lib/trackerF3Steps';
import { pageNow } from '../../lib/safety';

const COMPANY = 'QA Grocery';
const ITEM = 'QA_Item_GST12';

test("Scheme row without Basis → Create Scheme Item - Free/Discount, criteria Item → applicability today → row 1 QA_Item_GST12, Basis blank (Tab / Enter / next cell), From Qty 5, Unit PCS, Free Same Item, Free 1 → Save → warning 'Basis is required.' → not saved",
  { tag: ['@TC_GRBI_304', '@p3', '@masters', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_304', createsData: false });
  const sch = os.freshName('QA_Sch_304');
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
    await test.step("3-4. Scheme Name: a test name; Scheme Type: Item - Free/Discount; Selection Criteria: Item", async () => {
      await f3.header(app, sch, 'Item - Free/Discount', 'Item');
    });
    await test.step('5. In the applicability grid enter From date / To date = today and From / To time 00:00 - 23:59', async () => {
      await f3.applicability(app);
    });
    await test.step('6. Click Go To Grid; focus moves to the scheme detail grid (the item list opens)', async () => {
      await f3.gridItem(app, ITEM);
    });
    await test.step('7. Row 1: item QA_Item_GST12, Basis blank, From Qty 5, Unit PCS, Offer Type Free Same Item, Free 1', async () => {
      const t7 = await pageNow(app.page);
      onTab = await f3.leaveBlankTo(app, 'basis', 'Basis', 'fromquantity', '#txt-fromquantity-0');
      await f3.cellText(app, 'fromquantity', 5, 'From Qty 5');
      await f3.cellPick(app, 'unit', 'PCS', 'Unit PCS');
      await f3.cellPick(app, 'offertype', 'Free Same Item', 'Offer Type Free Same Item');
      await f3.cellText(app, 'freequantity', 1, 'Free 1');
      await f3.closeNextLine(app);
      inRow = (await f3.toastsSince(app, t7)).join(' | ');
      const basis = await f3.cellValue(app, 'basis');
      await app.note(`Row 1 Basis: '${basis}', From Qty '${await f3.cellValue(app, 'fromquantity')}', Unit '${await f3.cellValue(app, 'unit')}', Offer '${await f3.cellValue(app, 'offertype')}', Free '${await f3.cellValue(app, 'freequantity')}'`);
      if (!app.failed) expect(basis, 'Basis is left blank').toMatch(f3.BLANK);
    });
    await test.step('8. Click Save', async () => {
      onSave = await f3.saveAndRead(app);
    });
    await test.step('9. Read the warning', async () => {
      await app.screenshot('TC_GRBI_304_warning');
      await app.note(`Warning on leaving the blank Basis: '${onTab}'; all messages while row 1 was filled: '${inRow}'; on Save: '${onSave}'`);
      if (app.failed) return;
      expect(`${onTab} | ${onSave}`, "warning 'Basis is required.' on leaving the blank cell or on Save").toMatch(/Basis is required\./i);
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
