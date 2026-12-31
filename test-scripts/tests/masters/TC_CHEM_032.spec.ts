// TC_CHEM_032: Opening stock batch already expired at the start of the financial year shows "Batch Expired"   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it typed every value into 'the last input of the window' and
// did not check that the row is not stored.
// Data note: the sheet assumes the financial year of the QA company starts 01-04-2026 (UNVERIFIED); expiry 03/2026 is
// before it (and before today, 16-Dec-2026).
// QUESTION: the sheet ref says it is not known whether the row is blocked or only warned; the sheet's expected 'The row is
// not stored' is asserted after Esc without saving.
// Destructive: nothing is saved (Esc without saving).
// Test data: the batch item QA_BATCH_ITEM is made by lib/testData ensureItem when the company does not have it (no stock
// needed: the case adds an opening batch to it). The batch name gets the run time (os.freshName) so an earlier run's row
// can never be taken for this run's.
// Screens: Store List > Main Store > item > batch window as sales/TC_MCAU_047 (passed live). The batch grid's column ids
// are not in any source: the columns are found by their header text (Batch / Qty / M.R.P / Purchase Rate / Mfg / Exp).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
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


test('Opening stock batch expired before the FY start → Master > Opening Balance > Stock > Main Store > QA_BATCH_ITEM → new batch row Qty 1, MRP 100, Pur. Rate 70 → Expiry 03/2026 → Enter → "Batch Expired" → Esc without saving → the row is not stored',
  { tag: ['@TC_CHEM_032', '@p2', '@masters', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_032', createsData: true });
  const batch = os.freshName('QA_OS_EXP');
  let row = '0';
  let mark = 0;

  try {
    await test.step('Precondition: company QA Pharma Distribution, item QA_BATCH_ITEM (created when missing)', async () => {
      await app.useCompany('QA Pharma Distribution');
      await ensureItem(app, ITEM);
    });
    await test.step("1-3. Go to Master > Opening Balance > Stock; in 'Store List' select Main Store and press Enter; select QA_BATCH_ITEM and press Enter; the Opening Stock (batch) window opens", async () => {
      await openBatchWindow(app);
    });

    await test.step('4. Add a new row: Batch QA_OS_EXP; Qty 1; MRP 100; Purchase Rate 70', async () => {
      const r = await newRow(app);
      if (!app.failed) expect(r, 'a new (empty) row in the batch grid').not.toBeNull();
      row = r ?? '0';
      mark = (await getToasts(app.page)).length;
      await typeCell(app, row, 'batch', batch);
      await typeCell(app, row, 'qty', '1');
      await typeCell(app, row, 'mrp', '100');
      await typeCell(app, row, 'prate', '70');
    });

    await test.step('5. Expiry: 03/2026 (before the FY start)', async () => {
      await typeCell(app, row, 'expiry', '03/2026', '');
    });

    await test.step('6. Press Enter and read the alert', async () => {
      await app.press('Enter', { note: 'Enter' });
      await app.sleep(2);
      const said = await messages(app, mark);
      await app.note(`messages: ${said}`);
      await app.screenshot('TC_CHEM_032');
      if (!app.failed) expect(said, "Alert 'Batch Expired'").toMatch(/Batch Expired/i);
      await closeAlert(app);
    });

    await test.step('7. Press Esc without saving', async () => {
      await leaveWithoutSaving(app);
      const kept = await stored(app, batch);
      if (!app.failed) expect(kept, 'the row is not stored').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveWithoutSaving(app);
    });
  }
});
