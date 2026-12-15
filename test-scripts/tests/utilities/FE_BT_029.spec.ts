// FE_BT_029: Long item name does not push other fields out of place on a landscape template (MBC-16148)   (P3, Edge)
// Expected: Per jira expected behaviour: layout stays aligned for short and long names; text adjusts inside its area.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 30; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; item QA_BT_VeryLongItemName_ABCDEFGHIJKLMNOPQRSTUVWXYZ_0123456789 and a short-name item
// Test data (sheet): landscape template QA_BT_Land with Item Name, MRP, Barcode
// Sheet notes: Open bugs: likely to fail.
// Company QA GST Chemist; data: item QA_BT_VeryLongItemName_ABCDEFGHIJKLMNOPQRSTUVWXYZ_0123456789 (BLOCKED when missing) and QA_Item_GST12;
//   landscape template QA_BT_Land_<ddHHmmss> (deleted)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: alignment is visual: the check is that every label still prints its MRP and barcode image; confirm on the screenshot
// TODO live: open bugs MBC-16148 / MBC-17803: likely to fail
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Long item name does not push other fields out of place → landscape template QA_BT_Land with Item Name, MRP, Barcode Image → Print Barcode the long-name item and a short-name item → Preview → both labels keep MRP and barcode (layout aligned)',
  { tag: ['@FE_BT_029', '@p3', '@utilities', '@barcode', '@design-long-text'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_029', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const LONG = 'QA_BT_VeryLongItemName_ABCDEFGHIJKLMNOPQRSTUVWXYZ_0123456789';
  const name = bc.freshName('QA_BT_Land');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'MRP', 'Barcode Image'], { paper: 'Custom', unit: 'MM', paperW: 75, paperH: 38, columns: 1, rows: 1, width: 75, height: 38 });
    await bc.openPrintBarcode(app);
    await bc.itemWise(app, [LONG, bc.ITEM1]);
    for (const r of await bc.gridRows(app)) await bc.setPrintQty(app, r._row, 1);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const pdf = await bc.preview(app, 'FE_BT_029');
    expect(pdf.text, 'the long name is printed (start of it)').toContain(LONG.slice(0, 15));
    expect(pdf.text, 'the short name is printed').toContain(bc.ITEM1);
    expect(pdf.images.length, 'each label keeps its barcode image').toBeGreaterThanOrEqual(2);
    expect(bc.count(pdf.text.toUpperCase(), 'MRP') >= 2 || (pdf.text.match(/\d+\.\d{2}/g) ?? []).length >= 2, 'each label keeps its MRP').toBe(true);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Land_'); });
  }
});
