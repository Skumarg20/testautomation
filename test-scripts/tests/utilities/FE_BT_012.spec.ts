// FE_BT_012: Category is shown while printing barcode of a parameter item (MBC-18166)   (P3, Functional)
// Expected: Category value appears for the variant rows / label.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 13; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; QA_Saree with Category, parameter group, stock
// Test data (sheet): QA_Saree
// Sheet notes: Existing TC_GARM_110 (Valid, kept)
// Company QA Garment; data: QA_Saree with a Category (BLOCKED when missing); a template with Category ticked is made per run and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: Item List column caption 'Category'
// TODO live: MBC-18166
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Category is shown while printing barcode of a parameter item → template with Item Name, Category, Barcode Number → Print Barcode Item Wise QA_Saree → P Print → that template → Preview → the category value is on the label',
  { tag: ['@FE_BT_012', '@p3', '@utilities', '@barcode', '@label-content-category'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_012', createsData: true });
  await app.useCompany(bc.GARMENT);
  const tpl = bc.freshName('QA_BT_Cat');
  try {
    const cat = await bc.itemListValue(app, 'QA_Saree', 'Category');
    bc.needData(cat !== '', 'item QA_Saree with a Category in QA Garment');
    await bc.ensureTemplate(app, tpl, ['Item Name', 'Category', 'Barcode Number']);
    await bc.printWith(app, ['QA_Saree'], tpl);
    const pdf = await bc.preview(app, 'FE_BT_012');
    expect(pdf.text, `Category ${cat} on the label`).toContain(cat);
    await bc.closeWindows(app, 4);
    await bc.home(app);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Cat_'); });
  }
});
