// TC_GRBI_189: POS save with an item at zero rate shows 'Please enter salePurchaserate'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: SUPPORTING
// Preconditions:
//   - Settings: Control Room > POS? = Yes
//   - Data: an item with sale rate 0.00 and MRP 0.00
//   - Manual steps: Open POS -> add the item Qty 1 -> Save
//   - KB: pos-counter-sale.md 3.2 step 3 (zero rate -> AlertMsg.validRate 'Please enter salePurchaserate ', global.ts:19356)
// Expected:
//   - Alert 'Please enter salePurchaserate' and the bill is not saved
// Sources: pos-counter-sale.md (from the case); TC_GRBI_185/205 (POS, not run), TC_CSAL_066 (cash tender message in Sale Bill, passed), TC_CSAL_144
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS zero rate → item with rate 0.00 and MRP 0.00 → save → \'Please enter salePurchaserate\', not saved', { tag: ['@TC_GRBI_189', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts); no QA grocery/billing item has rate 0 and MRP 0 (QA_Item_Rate0 exists only in QA Automobile)');
  app.meta({ id: 'TC_GRBI_189', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: POS? = Yes for this test (one-way: the library never turns it on, so the test is SKIPPED until a QA company with POS has been made; put back after it)
  await app.ensureSetting('POS? = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  await app.clickText('QA_Item_GST12', { note: 'Pick QA_Item_GST12 from the item list on the right' });
  // Not established (see the fixme reason):
  //   item with rate 0.00 and MRP 0.00 → save → 'Please enter salePurchaserate', not saved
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
