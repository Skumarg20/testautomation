// FE_BT_048: Batch-wise setup with no barcode in item master prints the batch barcode   (P2, Integration)
// Expected: Label shows barcode 8900000000024 with batch rate and MRP (not blank).
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 49; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist (Batch wise); QA_BT_NoMasterBC with no item barcode, batch B1 barcode 8900000000024
// Test data (sheet): -
// Company QA GST Chemist; data: item QA_BT_NoMasterBC with no item barcode and batch B1 barcode (sheet 8900000000024; BLOCKED when the item is
//   missing); template with Barcode Number, Rate, MRP made per run and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: the batch barcode is read from the grid Barcode column
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Batch-wise setup with no item barcode prints the batch barcode → template with Item Name, Barcode Number, Rate, MRP → Print Barcode QA_BT_NoMasterBC via Item Wise and Manual Item Wise → Preview → the batch barcode with batch rate and MRP (not blank)',
  { tag: ['@FE_BT_048', '@p2', '@utilities', '@barcode', '@label-content-batch-barcode'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_048', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const ITEM = 'QA_BT_NoMasterBC';
  const name = bc.freshName('QA_BT_BatchBC');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'Barcode Number', 'Rate', 'MRP']);
    for (const crit of ['Item Wise', 'Manual Item Wise']) {
      await bc.openPrintBarcode(app);
      await bc.criteria(app, crit);
      await app.waitText('Select Item');
      bc.needData(await bc.inPicker(app, ITEM), `item ${ITEM} (no item barcode, batch B1 with a barcode)`);
      await bc.tickInPicker(app, ITEM);
      await bc.pickerOk(app);
      const row = bc.rowOf(await bc.gridRows(app), ITEM);
      const code = bc.col(row, 'Barcode');
      expect(code, `${crit}: the batch barcode is used`).not.toBe('');
      await bc.pressPrint(app);
      await bc.chooseFormat(app, name);
      const pdf = await bc.preview(app, `FE_BT_048_${crit.replace(/ /g, '')}`);
      expect(pdf.text, `${crit}: barcode ${code}`).toContain(code);
      expect((pdf.text.match(/\d+\.\d{2}/g) ?? []).length, `${crit}: batch rate and MRP printed (not blank)`).toBeGreaterThanOrEqual(2);
      await bc.closeWindows(app, 4);
    }
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_BatchBC_'); });
  }
});
