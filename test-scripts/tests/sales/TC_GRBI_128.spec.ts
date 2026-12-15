// TC_GRBI_128: Supermarket 'mrp wise' barcode scan in sale bill loads the item and MRP batch (regression MBC-14307)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Barcode Required = mrp wise
//   - Data: item purchased at two MRPs (40 and 45) with separate barcodes (manual barcode)
//   - Manual steps: Sale > Bill -> scan the MRP 45 barcode
//   - KB: jira:MBC-14307 (Bug Done: MRP wise manual barcode showed 'BARCODE NOT AVILBLE'); CFG-35
// Expected:
//   - Item added with the MRP 45 batch; no 'Not Available' alert
// Sources: jira:MBC-14307 (from the case); TC_GRBI_129
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Supermarket mrp wise barcode (MBC-14307) → Barcode Required = mrp wise → sale bill → scan the MRP 45 barcode → item with the MRP 45 batch, no \'Not Available\'', { tag: ['@TC_GRBI_128', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No QA grocery item was purchased at two MRPs (40 / 45) with manual barcodes');
  app.meta({ id: 'TC_GRBI_128', createsData: false });
  // Open the QA test company QA GST Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA GST Grocery');
  // Control Room: Barcode Required = mrp wise for this test (MRP-wise barcodes; put back after it)
  await app.ensureSetting('Barcode Required = mrp wise');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   type the MRP 45 barcode in the barcode cell + Enter
  //   row MRP 45.00; no "Not Available" alert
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
