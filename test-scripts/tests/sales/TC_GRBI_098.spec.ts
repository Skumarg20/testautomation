// TC_GRBI_098: POS: F8 with the agent not running / scale not connected shows 'Device not found'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: SUPPORTING
// Preconditions:
//   - Settings: Weighing Scale Required = Yes; Parameters wise Inventory = No
//   - Data: Marg Books Agent stopped (or scale unplugged)
//   - Manual steps: Sale > POS -> add an item -> focus Qty cell -> press F8
//   - KB: pos-counter-sale.md section 8 (status != 1 -> AlertMsg.deviceNotFound 'Device not found'); api POST Paytm/ReadPort (PaytmController.cs:83-96)
// Expected:
//   - Alert 'Device not found' is shown
//   - Quantity cell keeps its previous value
// Sources: pos-counter-sale.md 8 (from the case); TC_GRBI_101 (sale bill F8, passed), TC_GRBI_185
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS F8 without a scale → Weighing Scale Required = Yes → POS → add an item → Qty cell → F8 → alert Device not found, quantity unchanged', { tag: ['@TC_GRBI_098', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_098', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: POS? = Yes for this test (one-way: the library never turns it on, so the test is SKIPPED until a QA company with POS has been made; put back after it)
  await app.ensureSetting('POS? = Yes');
  // Control Room: Weighing Scale Required = Yes for this test (F8 reads the scale; put back after it)
  await app.ensureSetting('Weighing Scale Required = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  await app.clickText('QA_Item_GST12', { note: 'Pick QA_Item_GST12 from the item list on the right' });
  // Not established (see the fixme reason):
  //   focus the POS Qty cell of row 1
  //   press F8; waitText('Device not found'); quantity stays 1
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
