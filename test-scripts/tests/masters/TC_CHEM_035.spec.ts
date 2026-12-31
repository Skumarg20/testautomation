// TC_CHEM_035: Opening stock batch: purchase rate above MRP rejected when Control Room 4163 = No   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it only looked for any toast / window and never did the 'Yes'
// half of the case.
// Setting: 'Billing rate greater then M.R.P on purchase' (CR 4163) = No first (ensureSetting = the backup), Yes in step 6,
// back to No in step 8; journaled, so the fixture puts the company's own value back after the test.
// Data note: the sheet gives no expiry, so none is typed (30-Dec-2026; the draft's expiry made the app say 'Quantity
// Required!' first). Live text 30-Dec-2026: 'Purchase Rate Should Be Less Or Equal To M.R.P' (checked by its words).
// 'Row not accepted' is checked as: after the message the cursor stays in Purchase Rate (editor open, the typed 120 held
// for correction; live F4_3 30-Dec-2026); with Yes the cursor moves on and 120 is kept.
// Destructive: changes a Control Room setting (put back); nothing is saved (Esc without saving).
// Test data: the batch item QA_BATCH_ITEM is made by lib/testData ensureItem when the company does not have it (no stock
// needed: the case adds an opening batch to it). The batch name gets the run time (os.freshName) so an earlier run's row
// can never be taken for this run's.
// Screens: Store List > Main Store > item > batch window as sales/TC_MCAU_047 (passed live). The batch grid's column ids
// are not in any source: the columns are found by their header text (Batch / Qty / M.R.P / Purchase Rate / Mfg / Exp).
// Written 16-Dec-2026 from the sheet steps; run 30-Dec-2026 (tracker F4_3: the 'No' half seen live, see above).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
import { getToasts } from '../../lib/safety';
import * as f4 from '../../lib/trackerF4Steps';

// ---- Opening Balance > Stock > Main Store > item: the batch window steps are shared in lib/trackerF4Steps (30-Dec-2026):
// columns by their col-id (the fields of ItemBatchComponent.columnDefs: batchName, OpeningQuantity, mrp, pRate, mfgDate,
// expiryDate), the grid scrolled sideways until a column is drawn. The 16-Dec draft found columns by header text, but
// the headers carry the currency sign ('₹  M.R.P'), so 'M.R.P' was never found (base run 30-Dec-2026).
const ITEM = 'QA_BATCH_ITEM';
type Col = f4.BatchCol;
const openBatchWindow = (app: App) => f4.openBatchWindow(app, ITEM);
const newRow = f4.newBatchRow;
const typeCell = f4.typeBatchCell;
const cellText = f4.batchCellText;
const messages = f4.messagesSince;
const closeAlert = f4.closeAlert;
const leaveWithoutSaving = f4.leaveBatchWithoutSaving;
const stored = (app: App, batch: string) => f4.batchStored(app, ITEM, batch);
const colId = async (app: App, col: Col): Promise<string> => ((await f4.showCol(app, col)) ? f4.BATCH_COL[col] : '');


const RATE_MSG = /(purchase|pur\.?|p\.)\s*rate.{0,60}(m\.?\s*r\.?\s*p|greater|more|exceed)|(m\.?\s*r\.?\s*p).{0,60}(purchase|pur\.?|p\.)\s*rate/i;

/** Steps 1-4: the batch window, a new row: Batch, Qty 1, MRP 100, Purchase Rate 120, Enter. Returns [row, messages]. */
async function rowAboveMrp(app: App, batch: string): Promise<[string, string]> {
  await openBatchWindow(app);
  const r = await newRow(app);
  if (!app.failed) expect(r, 'a new (empty) row in the batch grid').not.toBeNull();
  const row = r ?? '0';
  const mark = (await getToasts(app.page)).length;
  // the sheet's order and values only (the 16-Dec draft also typed an expiry between Batch and Qty, which made the app
  // say 'Quantity Required!' first: F4_3 30-Dec-2026)
  await typeCell(app, row, 'batch', batch);
  await typeCell(app, row, 'qty', '1');
  await typeCell(app, row, 'mrp', '100');
  await typeCell(app, row, 'prate', '120');   // typed, then Enter
  await app.sleep(1);
  const said = await messages(app, mark);
  await app.note(`messages: ${said}`);
  return [row, said];
}

/** Where the cursor is after Enter on Purchase Rate (noted for the evidence). */
async function cursorAfterRate(app: App): Promise<string> {
  const at = await f4.batchCursor(app);
  await app.note(`cursor after Enter on Purchase Rate: ${at ? `${at.col} row ${at.row}${at.editing ? ' (editing)' : ''}` : '(none)'}`);
  return at ? `${at.col}${at.editing ? ':editing' : ''}` : '';
}

test('Opening stock purchase rate above MRP → Billing rate greater then M.R.P on purchase = No → new batch row Qty 1, MRP 100, Pur. Rate 120 → Enter → "Purchase Rate Should Be Less Or Equal To M.R.P", the cursor stays on Pur. Rate → setting Yes → same row → accepted, 120 kept',
  { tag: ['@TC_CHEM_035', '@p2', '@masters', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_035', createsData: true });
  const batch = os.freshName('QA_OS_MRP');
  const SETTING = 'Billing rate greater then M.R.P on purchase';

  try {
    await test.step('Precondition: company QA Pharma Distribution, item QA_BATCH_ITEM (created when missing)', async () => {
      await app.useCompany('QA Pharma Distribution');
      await app.ensureSetting(`${SETTING} = No`);   // backup + the case's first value
      await ensureItem(app, ITEM);
    });

    await test.step("1-4. Go to Master > Opening Balance > Stock; Store List Main Store, Enter; QA_BATCH_ITEM, Enter; add a new row: Batch QA_OS_MRP; Qty 1; MRP 100; Purchase Rate 120; press Enter", async () => {
      await app.assertSetting(`${SETTING} = No`);
      const [row, said] = await rowAboveMrp(app, batch);
      await app.screenshot('TC_CHEM_035_no');
      await test.step('5. Read the message; press Esc', async () => {
        if (!app.failed) expect(said, 'With No: purchase-rate validation message (Global.PurchaseRateValidate)').toMatch(RATE_MSG);
        // 'row not accepted': the app holds the cursor in Purchase Rate (the editor stays open with the typed rate
        // selected for correction; batchitem.component.ts alert + enableSelectedGridCellForEdit), so the row cannot be
        // left. Live 30-Dec-2026 (F4_3): the editor still shows 120 while it is held, so the 16-Dec check 'Purchase Rate
        // 120 not kept' read the open editor; the cursor is the sheet's 'not accepted'.
        const at = await cursorAfterRate(app);
        await app.note(`Purchase Rate box while held: ${await cellText(app, row, 'prate')}`);
        if (!app.failed) expect(at, 'With No: the row is not accepted (the cursor stays in Purchase Rate)').toBe('pRate:editing');
        await closeAlert(app);
        await leaveWithoutSaving(app);
      });
    });

    await test.step("6. Set 'Billing rate greater then M.R.P on purchase' = Yes in Control Room (Esc > Save Changes Yes)", async () => {
      await app.setSetting(`${SETTING} = Yes`);
      await app.assertSetting(`${SETTING} = Yes`);
    });

    await test.step('7. Repeat steps 1-4', async () => {
      const [row, said] = await rowAboveMrp(app, batch);
      await app.screenshot('TC_CHEM_035_yes');
      const at = await cursorAfterRate(app);
      const rate = await cellText(app, row, 'prate');
      if (!app.failed) {
        expect(said, 'With Yes: no purchase-rate validation message').not.toMatch(RATE_MSG);
        expect(os.num(rate), 'With Yes: the row is accepted (Purchase Rate 120 kept)').toBe(120);
        expect(at, 'With Yes: the row is accepted (the cursor moved on from Purchase Rate)').not.toBe('pRate:editing');
      }
      await leaveWithoutSaving(app);
    });

    await test.step('8. Restore the setting', async () => {
      await app.setSetting(`${SETTING} = No`);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveWithoutSaving(app);
    });
  }
});
