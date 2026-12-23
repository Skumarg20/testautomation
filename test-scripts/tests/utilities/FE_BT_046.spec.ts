// FE_BT_046: Blank rates and parameter fields print blank, not "Parameter 1"   (P3, Edge)
// Expected: Those fields are empty on the label.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 47; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; item with empty Rate-B and an unused parameter; template with Rate-B and parameter fields
// Test data (sheet): -
// Company QA Garment; data: QA_Shirt stands for the item with an empty Rate-B and an unused parameter; template with Rate-B and parameter fields
//   made per run and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: field captions 'Rate-B' / 'Parameter 1' in Choose Feilds; that QA_Shirt has no Rate-B and an unused parameter is an assumption
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Blank rates and parameter fields print blank, not "Parameter 1" → template with Item Name, Rate-B, Parameter 1..3 → Print Barcode Item Wise QA_Shirt → Preview → those fields are empty (no "Parameter 1" text, no placeholder)',
  { tag: ['@FE_BT_046', '@p3', '@utilities', '@barcode', '@label-content-blanks'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_046', createsData: true });
  await app.useCompany(bc.GARMENT);
  const name = bc.freshName('QA_BT_Blank');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'Rate-B', 'Parameter 1', 'Parameter 2', 'Parameter 3']);
    await bc.printWith(app, [bc.SHIRT], name);
    const pdf = await bc.preview(app, 'FE_BT_046');
    expect(pdf.text, 'the label is printed').toContain(bc.SHIRT);
    expect(pdf.text, 'no "Parameter 1" caption for an unused parameter').not.toMatch(/Parameter\s*\d/i);
    expect(pdf.text, 'no unfilled placeholder').not.toMatch(/\{\{|Rate-B/);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Blank_'); });
  }
});
