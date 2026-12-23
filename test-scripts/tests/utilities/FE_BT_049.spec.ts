// FE_BT_049: Purchase Bill Wise label uses the bill's batch MRP and unit, not the item master MRP   (P2, Integration)
// Expected: Batch MRP shows 250.00, item MRP shows 150.00, unit is printed.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 50; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; item MRP 150, purchase bill batch MRP 250, unit Box
// Test data (sheet): -
// Company QA GST Chemist; data: a NEW purchase bill per run of QA_Item_GST12 with a new batch whose MRP = item MRP + 100 (sheet: item MRP 150, batch
//   MRP 250, unit Box) from QA_Supplier; deleted afterwards. Template with MRP, Batch MRP, Unit made per run and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: purchase batch entry: Batch Details window MRP box #txtmrp (purchase-live-run-facts) after the new batch name; the order of the
//   batch/expiry/qty cells is a guess
// TODO live: field caption 'Unit'; unit read from the grid 'Packing' / 'Unit' column
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';
import * as ps from '../../lib/purchaseSteps';

test('Purchase Bill Wise label uses the bill\'s batch MRP and unit → purchase QA_Item_GST12, new batch with MRP item MRP + 100 → Print Barcode → Purchase Bill Wise → the bill → template with MRP, Batch MRP, Unit → Preview → Batch MRP = the bill\'s, item MRP = master\'s, unit printed',
  { tag: ['@FE_BT_049', '@p2', '@utilities', '@barcode', '@label-content-purchase-bill'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_049', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const name = bc.freshName('QA_BT_PurMrp');
  const inv = `QA${Date.now().toString().slice(-8)}`;
  try {
    const itemMrp = bc.num(await bc.itemListValue(app, bc.ITEM1, 'M.R.P'));
    const batchMrp = itemMrp + 100;
    // purchase bill with a new batch at the higher MRP
    await ps.newPurchaseBill(app);
    await ps.pickPartyOr(app, 'QA_Supplier_Reg', 'QA_Supplier');
    await ps.billHeader(app, inv);
    await ps.pickItem(app, bc.ITEM1);
    await ps.newBatch(app, bc.freshName('B'));
    await app.fill('#txtmrp', batchMrp, { optional: true, insideModal: true, note: `Batch MRP ${batchMrp}` });
    await app.press('Enter', { optional: true, target: '#txtmrp' });
    await ps.expiry(app, '1228', 'Tab');
    await ps.cell(app, 'quantity', 2);
    await ps.savePurchaseBill(app);
    await ps.leaveBill(app);
    await bc.ensureTemplate(app, name, ['Item Name', 'MRP', 'Batch MRP', 'Unit']);
    await bc.openPrintBarcode(app);
    await bc.purchaseBillWise(app, inv);
    const row = bc.rowOf(await bc.gridRows(app), bc.ITEM1);
    const unit = bc.col(row, 'Unit', 'Packing');
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    const pdf = await bc.preview(app, 'FE_BT_049');
    expect(pdf.text, `Batch MRP ${batchMrp.toFixed(2)} (the bill's)`).toContain(batchMrp.toFixed(2));
    expect(pdf.text, `item MRP ${itemMrp.toFixed(2)} (master)`).toContain(itemMrp.toFixed(2));
    expect(unit, 'the row has a unit').not.toBe('');
    expect(pdf.text, `unit ${unit}`).toContain(unit);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => {
      await bc.deletePurchase(app, inv);
      await bc.deleteTemplatesLike(app, 'QA_BT_PurMrp_');
    });
  }
});
