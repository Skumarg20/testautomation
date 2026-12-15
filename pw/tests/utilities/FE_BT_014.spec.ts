// FE_BT_014: Print Barcode Category Wise / Company Wise include parameter items' variants   (P3, Functional)
// Expected: Variant rows of QA_Shirt are listed with their barcodes (open question in KB).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 15; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; QA_Shirt in a category and company
// Test data (sheet): -
// Sheet notes: Existing TC_GARM_112 (Valid, kept)
// Company QA Garment; data: QA_Shirt's Category and Company read from the Item List
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: Item List captions 'Category' / 'Company'
// TODO live: pickers of Category Wise / Company Wise: row found by its name
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print Barcode Category Wise / Company Wise include parameter items\' variants → Category Wise → QA_Shirt\'s category → Ok → QA_Shirt variant rows with barcodes → Company Wise → its company → same',
  { tag: ['@FE_BT_014', '@p3', '@utilities', '@barcode', '@print-barcode-category-company-wise'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_014', createsData: false });
  await app.useCompany(bc.GARMENT);
  const cat = await bc.itemListValue(app, bc.SHIRT, 'Category');
  const comp = await bc.itemListValue(app, bc.SHIRT, 'Company');
  for (const [crit, value] of [['Category Wise', cat], ['Company Wise', comp]] as const) {
    bc.needData(value !== '', `QA_Shirt ${crit.split(' ')[0]}`);
    await bc.openPrintBarcode(app);
    await bc.criteria(app, crit);
    bc.needData(await bc.inPicker(app, value), `${value} in the ${crit} list`);
    await bc.tickInPicker(app, value);
    await bc.pickerOk(app);
    const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === bc.SHIRT);
    await app.screenshot(`FE_BT_014_${crit.split(' ')[0]}`);
    expect(rows.length, `${crit}: QA_Shirt variant rows`).toBeGreaterThan(0);
    expect(rows.every((r) => bc.col(r, 'Barcode') !== ''), `${crit}: each with its barcode`).toBe(true);
  }
  await bc.home(app);
});
