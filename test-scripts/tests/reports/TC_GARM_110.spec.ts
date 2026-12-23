// TC_GARM_110: Category is shown in the Print Barcode parameter window (MBC-18166)   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data: the sheet's item QA_Saree (Category set, parameter group and stock). It is NOT in backend/config/qa_data.json
// and the script cannot buy it (its parameter group is not known), so it is only checked: when QA_Saree or its Category
// is missing the case is BLOCKED (test data missing), not failed. Its Category is read from the Item List.
// QUESTION: QA_Saree is not part of the QA Garment data set (only QA_Shirt is); it must be created by hand (item with a
// Category, in a parameter group, with variant stock) for this case to run.
// Destructive: no (nothing is saved or printed).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

// Print Barcode screen: lib/barcodeSteps (route /report/printbarcode with the top-search fallback of reports/TC_GARM_106,
// Print Criteria select#Type, picker window tick + Ok, grid read by header text, 'P Print' -> format window, 'F Preview'
// read as a PDF, Esc Close). The format window's Print is NEVER pressed: no label goes to a printer.

const CO = 'QA Garment';
const SAREE = 'QA_Saree';

test('Category is shown in the Print Barcode parameter window (MBC-18166)',
  { tag: ['@TC_GARM_110', '@p3', '@reports', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_110', createsData: false });
  let category = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(CO);
    category = (await bc.itemListValue(app, SAREE, 'Category')).trim();
    bc.needData(app.failed || !!category, `${SAREE} with a Category (Master > Item)`);
  });

  await test.step("2. In the top search type 'print bar' and open 'Print Barcode' (heading 'Barcode Printing', store Main Store)", async () => {
    await bc.openPrintBarcode(app);
  });

  await test.step('3. Print Criteria: Item Wise, search QA_Saree, tick it, Ok', async () => {
    await bc.itemWise(app, [SAREE]);
  });

  await test.step('4. Read the parameter rows / window columns', async () => {
    const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product', 'Item') === SAREE);
    await app.screenshot('TC_GARM_110');
    expect(rows.length, `${SAREE} has variant rows in the grid`).toBeGreaterThan(0);
    for (const r of rows) {
      expect.soft(bc.col(r, 'Category'), `row ${r._row}: Category "${category}" is shown (regression MBC-18166)`).toBe(category);
    }
    expect(test.info().errors, "Category value is shown for QA_Saree's variant rows").toHaveLength(0);
  });

  await test.step('5. Press F9 Clear', async () => {
    await app.press('F9', { note: 'F9 Clear (nothing is printed)' });
    await app.sleep(1.5);
    await bc.home(app);
  });
});
