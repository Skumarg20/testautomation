// TC_GRBI_197: POS bill rate above M.R.P is blocked when 'Billing rate greater then M.R.P on sale' = 2
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > POS? = Yes; Billing rate greater then M.R.P on sale (CR 4124) = 2 (block), then 3 (warn)
//   - Data: an item with MRP 50.00
//   - Manual steps: Open POS -> add the item -> change the rate to 55.00
//   - KB: SUB_BRIEF fact CR 4124 (template.pos.decimalformat.ts:164,242: '2' blocks, '3' warns)
// Expected:
//   - With 4124 = 2 the rate 55.00 is not accepted in the POS grid
//   - With 4124 = 3 a warning is shown and the rate can be kept
// Sources: pos-counter-sale.md (from the case); TC_GRBI_185/205 (POS, not run), TC_CSAL_066 (cash tender message in Sale Bill, passed), TC_CSAL_144
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS rate above MRP → CR 4124 = No (block) → rate 55 on an MRP 50 item → not accepted → 4124 = Alert → warning, rate kept', { tag: ['@TC_GRBI_197', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_197', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: POS? = Yes for this test (one-way: the library never turns it on, so the test is SKIPPED until a QA company with POS has been made; put back after it)
  await app.ensureSetting('POS? = Yes');
  // Control Room: Billing rate greater then M.R.P on sale = No for this test (blocks; then Alert; put back after it)
  await app.ensureSetting('Billing rate greater then M.R.P on sale = No');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  await app.clickText('QA_Item_GST12', { note: 'Pick QA_Item_GST12 from the item list on the right' });
  // Not established (see the fixme reason):
  //   CR 4124 = No (block) → rate 55 on an MRP 50 item → not accepted → 4124 = Alert → warning, rate kept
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
