// FE_BT_017: Opening quantity entered per barcode shows serial-wise barcodes in Print Barcode (MBC-4115)   (P3, Integration)
// Expected: Each opening unit gets its own serial-wise barcode.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 18; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Mobile Trade; parameter item with opening per barcode
// Test data (sheet): -
// Sheet notes: Existing TC_MCAU_102 (Valid, kept)
// Company QA Mobile Trade; data: QA_Item_IMEI_OP (existing parameter item with opening per barcode)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: QA_Item_IMEI_OP stands for "parameter item with opening per barcode"
// TODO live: MBC-4115
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Opening quantity entered per barcode shows serial-wise barcodes → Print Barcode → Item Wise → QA_Item_IMEI_OP → each opening unit its own barcode → Preview shows each serial-wise barcode',
  { tag: ['@FE_BT_017', '@p3', '@utilities', '@barcode', '@print-barcode-serial'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_017', createsData: false });
  await app.useCompany(bc.MOBILE);
  const ITEM = 'QA_Item_IMEI_OP';
  await bc.openPrintBarcode(app);
  await bc.itemWise(app, [ITEM]);
  const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === ITEM);
  expect(rows.length, 'serial-wise rows').toBeGreaterThan(0);
  const codes = rows.map((r) => bc.col(r, 'Barcode'));
  expect(new Set(codes).size, 'each opening unit its own barcode').toBe(rows.length);
  expect(rows.every((r) => bc.printQty(r) === 1), 'one unit per barcode').toBe(true);
  await bc.pressPrint(app);
  const pdf = await bc.preview(app, 'FE_BT_017');
  for (const c of codes) expect(pdf.text, `serial barcode ${c}`).toContain(c);
  await bc.closeWindows(app, 4);
  await bc.home(app);
});
