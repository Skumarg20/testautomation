// TC_GRBI_184: POS item discount 10 % on a Rs 200 item gives line amount Rs 180
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > POS? = Yes
//   - Data: an item with rate 200.00, stock 10, GST 0 %
//   - Manual steps: Open POS -> add the item, Qty 1 -> in 'Disc.' enter 10 -> read the amount and the bill total -> Save
//   - KB: careportal:307770#4 (Disc. option: enter the percentage, example 200 and 10), pos-counter-sale.md section 1 (PosCalculation: discount, tax, cess, expense grid)
// Expected:
//   - Line amount = 200 - 10 % = 180.00 and the bill total is 180.00
//   - The saved bill shows discount 20.00 for the line
// Sources: pos-counter-sale.md (from the case); TC_GRBI_185/205 (POS, not run), TC_CSAL_066 (cash tender message in Sale Bill, passed), TC_CSAL_144
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS item discount → item rate 200 Qty 1 → Disc. 10 → line amount 180.00, bill total 180.00, saved discount 20.00', { tag: ['@TC_GRBI_184', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_184', createsData: false });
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
  //   item rate 200 Qty 1 → Disc. 10 → line amount 180.00, bill total 180.00, saved discount 20.00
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
