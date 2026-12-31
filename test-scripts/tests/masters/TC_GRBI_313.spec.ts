// TC_GRBI_313: Buy X Get Y Free row without No of Item shows 'No of item required.'   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word);
//   tracker 'MargBooks_QA_Tracker_Date_Wise.xlsx' sheet 'Testing Team' row 541 (Priyanka: 'Working fine').
// Test data the script makes itself: a scheme name QA_BXGY_313_<time> (the sheet's 'BXGY Check'; not saved). The item
//   company 'Others' is picked in the company window (it is in every QA company; 'Nestle' / 'Britannia' of the sheet are not).
// Data notes: company QA Grocery; Sales Promotions = Yes is set (No in the QA baseline; the fixture puts it back).
//   Basis '>=' and the first Offer Type are filled too (not in the sheet steps), so No of Item is the only blank cell;
//   the No of Item column is headed 'No. of Qty' and the Free Qty column 'Qty/Value' (live 30-Dec, probe F3_p1).
// When the message comes (code KB 30-Dec-2026, createscheme.component.ts): validateBeforeNavigation (:1997, colId
//   fromquantity) says AlertMsg.NoOfItemRequired ('No of item required.') for scheme type 5 (Buy X Get Y Free) when the
//   user moves on from the blank No of Item cell (Tab / arrow key); Save (saveData :1652-1770) keeps only rows with
//   basis, from quantity and offer type (type ComboOfferAnyItem) and otherwise says 'Please enter the required details!'.
//   So the script leaves the blank No of Item (Tab, Enter when the cursor stays, a click on Offer Type), picks the Offer
//   Type, types Free Qty 1, then Saves (the
//   scheme must not be saved). Only what the app says on leaving the blank cell or on Save counts: a message raised when
//   the cursor arrives in a cell is shown even when the cell is then filled (live 30-Dec, runs/F3_1 TC_GRBI_307).
//   All messages are logged.
//   Baseline run 30-Dec (runs/base): 'Tick the first company' timed out - the company window's checkbox is drawn in a
//   pinned column row of its own; the F3 pick step now ticks the row by its row-index (lib/trackerF3Steps.ts).
// Destructive: no (the clean-up deletes the scheme if a save went through).
// Written 16-Dec-2026 from the sheet steps; reworked 30-Dec-2026 by tracker agent F3.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as f3 from '../../lib/trackerF3Steps';
import { pageNow } from '../../lib/safety';

const COMPANY = 'QA Grocery';
const ITEM_COMPANY = 'Others';

test("Buy X Get Y row without No of Item → Create Scheme 'Buy X Get Y Free' → applicability today..+30 → criteria Company → Go To Grid, pick Others → Basis >=, No of Item blank (Tab / Enter / next celler / next cell), Offer Type, Free Qty 1 → Save → warning 'No of item required.' → not saved",
  { tag: ['@TC_GRBI_313', '@p2', '@masters', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_313', createsData: false });
  const sch = os.freshName('QA_BXGY_313');
  let noCol = '';
  let onTab = '';
  let inRow = '';
  let onSave = '';
  try {
    await test.step('1. Log in and open the company QA Grocery', async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Sales Promotions = Yes');   // No in the QA baseline: the fixture puts it back
    });
    await test.step('2. Open Master > Sales Promotions (the scheme list opens)', async () => {
      await f3.openSchemes(app);
    });
    await test.step('3. Click Create (or press F2): the Create Scheme screen opens', async () => {
      await f3.newScheme(app);
    });
    await test.step("4. Scheme Name: type 'BXGY Check' (a fresh test name)", async () => {
      await app.fill('#txtSchemeName', sch, { note: `Scheme Name ${sch}` });
    });
    await test.step("5. Scheme Type: select 'Buy X Get Y Free'", async () => {
      await f3.header(app, '', 'Buy X Get Y Free');
    });
    await test.step('6. Applicability grid: From Date = today, To Date = today + 30, From Time 00:00, To Time 23:59, Days = All', async () => {
      await f3.applicability(app, '{today+30}');
    });
    await test.step("7. Selection Criteria: select 'Company'", async () => {
      await app.select('#ddlSelectionCriteria', 'Company', { note: 'Selection Criteria Company' });
      await app.sleep(1);
    });
    await test.step('8. Click Go To Grid and pick one company', async () => {
      await app.click(f3.GO_TO_GRID, { note: 'Go to Grid (company list opens)' });
      await app.waitText('Select Company');
      await app.sleep(1.5);
      await f3.pickInWindow(app, ITEM_COMPANY);
      await app.assertVisible(`xpath=//div[@row-index="0"][contains(normalize-space(.),"${ITEM_COMPANY}")]`, { note: `Row 1 is ${ITEM_COMPANY}` });
    });
    await test.step("9. In the row: Basis '>=', leave 'No of Item' (heading 'No. of Qty') blank (Tab)", async () => {
      const t9 = await pageNow(app.page);
      await f3.cellPick(app, 'basis', '>=', "Basis '>='");
      noCol = await f3.colByHead(app, /No\.?\s*of\s*(Item|Qty)/i);
      onTab = await f3.leaveBlankTo(app, noCol, 'No of Item', 'offertype', '#drp-offertype-0');
      inRow = (await f3.toastsSince(app, t9)).join(' | ');
      const v = await f3.cellValue(app, noCol);
      await app.note(`No of Item (col ${noCol}) shows '${v}'`);
      if (!app.failed) expect(os.num(v), 'No of Item is left blank (0)').toBe(0);
    });
    await test.step('10. Offer Type: the first offer type; Free Qty (Qty/Value): type 1', async () => {
      const t10 = await pageNow(app.page);
      await f3.cellPick(app, 'offertype', /\S/, 'Offer Type: the first one in the list');
      await f3.cellText(app, 'freequantity', 1, 'Free Qty (Qty/Value) 1');
      await f3.closeNextLine(app);
      inRow = [inRow, ...(await f3.toastsSince(app, t10))].filter(Boolean).join(' | ');
      await app.note(`Row 1 Basis '${await f3.cellValue(app, 'basis')}', No of Item '${await f3.cellValue(app, noCol)}', Offer '${await f3.cellValue(app, 'offertype')}', Qty/Value '${await f3.cellValue(app, 'freequantity')}'`);
    });
    await test.step('11. Click Save', async () => {
      onSave = await f3.saveAndRead(app);
      await app.screenshot('TC_GRBI_313_warning');
      await app.note(`Warning on leaving the blank No of Item: '${onTab}'; all messages while the row was filled: '${inRow}'; on Save: '${onSave}'`);
      if (app.failed) return;
      expect(`${onTab} | ${onSave}`, "warning 'No of item required.' on leaving the blank No of Item or on Save").toMatch(/No of item required\./i);
      expect(onSave, 'Save is refused').not.toMatch(/saved successfully/i);
      await app.assertVisible('#txtSchemeName', { note: 'the cursor stays on the scheme (Create Scheme still open)' });
    });
    await test.step('12. Press Esc and leave without saving', async () => {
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
