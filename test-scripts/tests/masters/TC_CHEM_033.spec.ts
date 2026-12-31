// TC_CHEM_033: Opening stock batch within near-expiry days shows "Near Expiry => Expired on :"   (P2; QA Pharma Distribution)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it typed every value into 'the last input of the window'.
// Settings (precondition): 'Calculate Near Expiry Days' (Control Room 186) = 90, read from the app's copy of the Control
// Room; 'Near By On Sale & Purchase Bill Setting' (Control Room 70 nearExpiredItemsonBilling) = Indicate (the value '1' of
// the sheet) in Control Room > Expiry & MFG4 > Configure, journaled and put back by the fixture (live 30-Dec-2026: the
// 16-Dec labels 'Near Expiry Days' / 'Near Expired Items on Billing' are not Control Room rows).
// QUESTION: the sheet measures 'within 90 days' from the FY start (01-04-2026, UNVERIFIED), but expiry 05/2026 is already
// past today (16-Dec-2026): if the app compares with today it may say 'Batch Expired' instead. The sheet's expected alert
// is asserted.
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


test('Opening stock batch near expiry → Calculate Near Expiry Days 90, Near By On Sale & Purchase Bill Setting = Indicate → Master > Opening Balance > Stock > Main Store > QA_BATCH_ITEM → new batch row Qty 1, MRP 100, Pur. Rate 70 → Expiry 05/2026 → Enter → "Near Expiry => Expired on : <expiry>"',
  { tag: ['@TC_CHEM_033', '@p2', '@masters', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_033', createsData: true });
  const batch = os.freshName('QA_OS_NE');
  let row = '0';
  let mark = 0;

  try {
    await test.step("Precondition: company QA Pharma Distribution; 'Calculate Near Expiry Days' = 90; 'Near By On Sale & Purchase Bill Setting' = Indicate; item QA_BATCH_ITEM (created when missing)", async () => {
      await app.useCompany('QA Pharma Distribution');
      // 'Calculate Near Expiry Days' = Control Room 186 calculateNearExpiryDays (index 6, default 90) and the near-expiry
      // setting = Control Room 70 nearExpiredItemsonBilling (1 = Indicate, 2 = Ban), both in Control Room > Expiry & MFG4 >
      // Configure: 'Near By On Sale & Purchase Bill Setting' (live 30-Dec-2026, PROBE_F4_1: it was Ban; 186 was 90).
      // There is no Control Room row 'Near Expiry Days' (base run: EnvironmentNotReady).
      const days = await f4.profilerAction(app, 186, 6);
      await app.note(`Calculate Near Expiry Days (Control Room 186) = ${days}`);
      expect(days, "precondition 'Calculate Near Expiry Days' = 90 (Control Room 186)").toBe('90');
      await app.ensureSetting('Control Room > Expiry & MFG4 (Configure) > Near By On Sale & Purchase Bill Setting = Indicate');
      await ensureItem(app, ITEM);
    });
    await test.step("1-3. Go to Master > Opening Balance > Stock; in 'Store List' select Main Store and press Enter; select QA_BATCH_ITEM and press Enter; the Opening Stock (batch) window opens", async () => {
      await openBatchWindow(app);
    });

    await test.step('4. Add a new row: Batch QA_OS_NE; Qty 1; MRP 100; Purchase Rate 70', async () => {
      const r = await newRow(app);
      if (!app.failed) expect(r, 'a new (empty) row in the batch grid').not.toBeNull();
      row = r ?? '0';
      mark = (await getToasts(app.page)).length;
      await typeCell(app, row, 'batch', batch);
      await typeCell(app, row, 'qty', '1');
      await typeCell(app, row, 'mrp', '100');
      await typeCell(app, row, 'prate', '70');
    });

    await test.step('5. Expiry: 05/2026 (within 90 days of the FY start)', async () => {
      await typeCell(app, row, 'expiry', '05/2026', '');
    });

    await test.step('6. Press Enter and read the alert', async () => {
      await app.press('Enter', { note: 'Enter' });
      await app.sleep(2);
      const said = await messages(app, mark);
      await app.note(`messages: ${said}`);
      await app.screenshot('TC_CHEM_033');
      // 'Near Expiry => Expired on : <expiry>': the expiry shown as 05/2026, 05/26, a full date in May 2026 or 'May 2026'
      // (the sale side builds it as AlertMsg.NearExbatch + ' => ' + toUTCString().substr(8, 9), i.e. 'May 2026', KB
      // CommonService.singleBatchSelection)
      if (!app.failed) expect(said, "Alert 'Near Expiry => Expired on : <expiry>'").toMatch(/Near Expiry\s*=>\s*Expired on\s*:\s*[^|]*?(\b0?5[\/-](20)?26\b|\bMay[\s,-]*(20)?26\b)/i);
      await closeAlert(app);
    });

    await test.step('7. Press Esc without saving', async () => {
      await leaveWithoutSaving(app);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveWithoutSaving(app);
    });
  }
});
