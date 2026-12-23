// FE_BT_016: Print Barcode from a purchase bill of a parameter item: one label per unit with print name and linked parameter   (P2, Functional)
// Expected: One label per unit with the item print name and the linked parameter value.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 17; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Mobile Trade; purchase bill of a parameter item
// Test data (sheet): -
// Sheet notes: Existing TC_MCAU_101 (Valid, kept)
// Company QA Mobile Trade; data: the latest purchase bill in QA Mobile Trade must be of a parameter item (BLOCKED when the list is empty)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: the bill is the first (latest) row of the Purchase Bill Wise picker
// TODO live: print name / parameter value read from the grid row
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print Barcode from a purchase bill of a parameter item → Print Barcode → Purchase Bill Wise → the bill → P Print → F Preview → one label per unit with the print name and the linked parameter value',
  { tag: ['@FE_BT_016', '@p2', '@utilities', '@barcode', '@print-barcode-purchase-bill-wise-parameter'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_016', createsData: false });
  await app.useCompany(bc.MOBILE);
  await bc.openPrintBarcode(app);
  await bc.purchaseBillWise(app, '');
  const rows = await bc.gridRows(app);
  bc.needData(rows.length > 0, 'a purchase bill of a parameter item in QA Mobile Trade');
  await bc.pressPrint(app);
  const pdf = await bc.preview(app, 'FE_BT_016');
  for (const r of rows) {
    const code = bc.col(r, 'Barcode');
    if (code) expect(bc.count(pdf.text, code), `${code}: one label per unit (${bc.printQty(r)})`).toBe(bc.printQty(r));
    const param = Object.entries(r).find(([k, v]) => !/^(_row|product|packing|barcode|print qty|qty|batch)/i.test(k) && v)?.[1];
    if (param) expect(pdf.text, `linked parameter value ${param}`).toContain(param);
    expect(pdf.text, 'item print name').toContain(bc.col(r, 'Product'));
  }
  await bc.closeWindows(app, 4);
  await bc.home(app);
});
