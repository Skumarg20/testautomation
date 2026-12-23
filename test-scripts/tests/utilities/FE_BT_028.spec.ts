// FE_BT_028: Rotate a label element 90 deg; preview and print follow it   (P3, Functional)
// Expected: The barcode image is printed rotated 90 deg.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 29; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist
// Test data (sheet): QA_BT_Rot, Barcode Image Rotate 90
// Company QA GST Chemist; data: template QA_BT_Rot_<ddHHmmss> (deleted afterwards); QA_Item_GST12 Print Qty 1
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: selecting the Barcode Image element on the editor canvas (img inside the editor iframe) and the Rotate (deg) box are guessed
// TODO live: rotation in the PDF is judged by the barcode image being taller than wide (a horizontal barcode is wider than tall)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Rotate a label element 90 deg; preview and print follow it → Create (F2) → select Barcode Image → Rotate (deg) 90 → Save QA_BT_Rot → Print Barcode QA_Item_GST12 → that template → Preview → the barcode image is rotated 90 deg',
  { tag: ['@FE_BT_028', '@p3', '@utilities', '@barcode', '@design-rotate'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_028', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_Rot');
  try {
    await bc.openTemplateList(app);
    await bc.newDesign(app);
    await bc.labelSetup(app, bc.LABEL_2X1);
    await bc.tickField(app, 'Barcode Image');
    // 1. select the Barcode Image element; Rotate (deg) = 90
    const canvas = app.page.frames().find((f) => f !== app.page.mainFrame() && /tiny|editor|about:blank/i.test(f.url())) ?? app.page.mainFrame();
    await canvas.locator('img').first().click();
    await app.sleep(1);
    const rotate = app.page.locator('xpath=(//*[contains(normalize-space(text()),"Rotate")]/following::input[1])[1]');
    await rotate.fill('90');
    await rotate.dispatchEvent('input');
    await app.sleep(1);
    expect(await bc.designerHtml(app), 'the element carries the 90 deg rotation').toMatch(/rotate\(\s*90deg\s*\)|rotate\(90/i);
    await bc.setName(app, name);
    await bc.saveDesign(app);
    // 3. print with it
    await bc.printWith(app, [bc.ITEM1]);
    await bc.closeWindows(app);
    await bc.setPrintQty(app, bc.rowOf(await bc.gridRows(app), bc.ITEM1)?._row ?? 0, 1);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const pdf = await bc.preview(app, 'FE_BT_028');
    expect(pdf.images.length, 'the label has the barcode image').toBeGreaterThan(0);
    expect(pdf.images[0].h, 'barcode printed rotated 90 deg (taller than wide)').toBeGreaterThan(pdf.images[0].w);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Rot_'); });
  }
});
