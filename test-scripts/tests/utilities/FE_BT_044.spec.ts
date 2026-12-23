// FE_BT_044: Batch-wise company: each batch label prints its own Batch, Batch MRP and Batch Expiry   (P1, Integration)
// Expected: Label 1: B1, 100.00, B1 expiry; Label 2: B2, 150.00, B2 expiry. The MRP is not the same on both.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 45; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist (Barcode Required = Batch wise); QA_BT_Batch with batch B1 MRP 100 exp 12/2027 and B2 MRP 150 exp 06/2028;
//   template with Batch, Batch MRP, Batch Expiry Date
// Test data (sheet): -
// Company QA Pharma Distribution; data: QA_BATCH_ITEM with two or more batches of different MRP (sheet QA_BT_Batch B1 MRP 100 / B2 MRP 150 in QA
//   Chemist; BLOCKED when fewer); template with Batch, Batch MRP, Batch Expiry Date made per run and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: batch / MRP / expiry of each batch read from the grid columns (Batch, MRP, Expiry captions assumed)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Batch-wise company: each batch label prints its own Batch, Batch MRP and Batch Expiry → template with Batch, Batch MRP, Batch Expiry Date → Print Barcode Item Wise QA_BATCH_ITEM (each batch qty 1) → P Print → F Preview → each label its own batch, MRP and expiry; the MRP is not the same on both',
  { tag: ['@FE_BT_044', '@p1', '@utilities', '@barcode', '@label-content-batch'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_044', createsData: true });
  await app.useCompany(bc.PHARMA);
  const name = bc.freshName('QA_BT_Batch');
  try {
    await app.ensureSetting('Barcode Required = Batch wise');
    await bc.ensureTemplate(app, name, ['Batch', 'Batch MRP', 'Batch Expiry Date']);
    await bc.openPrintBarcode(app);
    await bc.itemWise(app, [bc.BATCH_ITEM]);
    const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === bc.BATCH_ITEM);
    const mrps = new Set(rows.map((r) => bc.num(bc.col(r, 'MRP', 'M.R.P', 'Batch MRP'))));
    bc.needData(rows.length >= 2 && mrps.size >= 2, `${bc.BATCH_ITEM} with two batches of different MRP`);
    for (const r of rows) await bc.setPrintQty(app, r._row, 1);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const pdf = await bc.preview(app, 'FE_BT_044');
    for (const r of rows) {
      const batch = bc.col(r, 'Batch');
      const mrp = bc.num(bc.col(r, 'MRP', 'M.R.P', 'Batch MRP')).toFixed(2);
      const exp = bc.col(r, 'Expiry', 'Exp');
      expect(pdf.text, `batch ${batch}`).toContain(batch);
      expect(pdf.text, `${batch}: batch MRP ${mrp}`).toContain(mrp);
      if (exp) expect(pdf.text.replace(/\//g, '-'), `${batch}: expiry ${exp}`).toContain(exp.replace(/\//g, '-'));
    }
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Batch_'); });
  }
});
