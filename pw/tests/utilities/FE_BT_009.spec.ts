// FE_BT_009: Print Barcode Purchase Bill Wise lists every variant with the purchased qty (MBC-16491)   (P1, Integration)
// Expected: Three rows with Print Qty 3, 2 and 5 (not 0).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 10; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; purchase bill with S/Black x3, M/Black x2, L/Red x5
// Test data (sheet): that bill
// Sheet notes: Existing TC_GARM_107 (Valid, kept); jira:MBC-12460 (HOLD) asks for editable print qty in bill-wise print.
// Company QA Garment; data: a NEW purchase bill per run: QA_Shirt S/Black x3, M/Black x2, L/Red x5 (deleted afterwards)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: adding variant rows 2 and 3 in the purchase variant window (garmentPurchase)
// TODO live: bill picker of Purchase Bill Wise: found by the supplier invoice no.
// TODO live: regression MBC-16491
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print Barcode Purchase Bill Wise lists every variant with the purchased qty → purchase QA_Shirt S/Black 3, M/Black 2, L/Red 5 → Print Barcode → Purchase Bill Wise → the bill → rows Print Qty 3, 2 and 5 (not 0)',
  { tag: ['@FE_BT_009', '@p1', '@utilities', '@barcode', '@print-barcode-purchase-bill-wise'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_009', createsData: true });
  await app.useCompany(bc.GARMENT);
  let inv = '';
  try {
    inv = await bc.garmentPurchase(app, [{ size: 'S', color: 'Black', qty: 3 }, { size: 'M', color: 'Black', qty: 2 }, { size: 'L', color: 'Red', qty: 5 }]);
    await bc.openPrintBarcode(app);
    await bc.purchaseBillWise(app, inv);
    const rows = await bc.gridRows(app);
    await app.screenshot('FE_BT_009');
    const v = (size: string, color: string) => rows.find((r) => Object.values(r).includes(size) && Object.values(r).includes(color));
    expect(rows.length, 'three rows').toBe(3);
    expect(bc.printQty(v('S', 'Black')), 'S/Black 3').toBe(3);
    expect(bc.printQty(v('M', 'Black')), 'M/Black 2').toBe(2);
    expect(bc.printQty(v('L', 'Red')), 'L/Red 5').toBe(5);
    await bc.home(app);
  } finally {
    await app.cleanup(async () => { if (inv) await bc.deletePurchase(app, inv); });
  }
});
