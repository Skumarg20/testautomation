// FE_BT_006: Require Barcode Print in Purchase? = Yes offers Barcode printing from a saved purchase bill   (P2, Integration)
// Expected: The drop-down offers 'Barcode'; it opens Barcode Printing for the purchased variants, then Print Barcode with Preview.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 7; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; CR 4159 set Yes (restore to No after)
// Test data (sheet): Purchase of QA_Shirt variants
// Sheet notes: Existing TC_GARM_046 (Valid, kept); Restore CR 4159 to No after the run.
// Company QA Garment; data: purchase of QA_Shirt Black/S x2 from QA_Supplier_Reg (TC_GARM_046 steps); the bill is deleted afterwards
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: setting put back automatically (sheet: restore to No)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Require Barcode Print in Purchase? = Yes offers Barcode from a saved purchase → setting Yes → save purchase of QA_Shirt variants → Purchase Bill list → open the bill → drop-down next to Print offers Barcode → Barcode Printing lists the purchased variants → Print → Print Barcode → Preview → close',
  { tag: ['@FE_BT_006', '@p2', '@utilities', '@barcode', '@purchase-bill-label-print'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_006', createsData: true });
  await app.useCompany(bc.GARMENT);
  let inv = '';
  try {
    // 1. Control Room > Barcode Management > Require Barcode Print in Purchase? = Yes (put back after the test)
    await app.setSetting('Require Barcode Print in Purchase? = Yes');
    // 2. Save a purchase bill of QA_Shirt variants
    inv = await bc.garmentPurchase(app, [{ size: 'S', color: 'Black', qty: 2 }]);
    // 3. Purchase > Bill list -> open the bill -> drop-down next to Print -> Barcode
    await bc.openPurchaseBill(app, inv);
    await app.click('xpath=(//button[normalize-space()="Print"]/following-sibling::button[contains(@class,"dropdown-toggle")])[1]', { note: 'Drop-down next to Print' });
    await app.sleep(1);
    await app.assertVisible('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Barcode"]', { note: "'Barcode' is offered" });
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Barcode"]');
    await app.waitText('Barcode Printing');
    // 4. the purchased variants; Print -> Print Barcode -> Preview -> close
    const rows = await bc.gridRows(app);
    expect(rows.some((r) => Object.values(r).includes('Black') && Object.values(r).includes('S')), 'the purchased variant Black/S is listed').toBe(true);
    await bc.pressPrint(app);
    expect(await bc.formatOpen(app), "'Print Barcode' window").toBe(true);
    const pdf = await bc.preview(app, 'FE_BT_006');
    expect(pdf.shown || pdf.text.trim() !== '', 'Preview shows the labels').toBe(true);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => {
      await bc.closeWindows(app, 4);
      await app.closeForm({ optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      if (inv) await bc.deletePurchase(app, inv);
    });
  }
});
