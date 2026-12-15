// TC_GRBI_122: POS: batch barcode picks the item, its batch and the batch rate when all three pick settings = Yes
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Barcode Required = Batch wise (Billing) / mrp wise (Supermarket); Pick item/batch/rate from barcode = Yes
//   - Data: item with two batches: B1 MRP 50 rate 48 barcode 7001; B2 MRP 55 rate 52 barcode 7002
//   - Manual steps: Sale > POS -> scan 7002
//   - KB: registry 4094/4095/4096; careportal:303480 (Batch Wise barcode changes per batch)
// Expected:
//   - Row shows the item, batch B2 and rate 52 without opening the batch window
// Sources: registry 4094/4095/4096, careportal:303480 (from the case)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS batch barcode → Barcode Required = Batch wise, pick item/batch/rate from barcode = Yes → POS → scan 7002 → item, batch B2, rate 52 without the batch window', { tag: ['@TC_GRBI_122', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts); no QA item has batches B1/B2 with barcodes 7001/7002');
  app.meta({ id: 'TC_GRBI_122', createsData: false });
  // Open the QA test company QA GST Billing General (the library puts it back to its baseline first)
  await app.useCompany('QA GST Billing General');
  // Control Room: POS? = Yes for this test (one-way: the library never turns it on, so the test is SKIPPED until a QA company with POS has been made; put back after it)
  await app.ensureSetting('POS? = Yes');
  // Control Room: Barcode Required = Batch wise for this test (batch barcodes; put back after it)
  await app.ensureSetting('Barcode Required = Batch wise');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  // Not established (see the fixme reason):
  //   scan 7002
  //   row: item, batch B2, rate 52.00
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
