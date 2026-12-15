// TC_GRBI_155: Selling 1 box + 5 pieces reduces base stock by 17 pieces
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Multi Unit Required In Sale = Yes, 2 units
//   - Data: item PCS / BOX 12, stock 60 pieces (5:0)
//   - Manual steps: Sale > Bill -> add item -> Unit1 1 and Unit2 5 -> Save -> open stock
//   - KB: CALC-INV-01 (quantity = DefaultQty x conversion merge); 09 doc 2.7 R13/R15 (SaleChallanBillMultiUnit stores unit, quantity, conversionQty); usp_SaleChallanBillMultiUnitUpdate
// Expected:
//   - Bill row quantity = 1 x 12 + 5 = 17
//   - Stock becomes 43 pieces (3:7)
// Sources: 06-calculation-engine.md CALC-002, 09 doc 2.7 (from the case); TC_CSAL_144 (QA Grocery multi unit qty cell)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Sell 1 box + 5 pieces → save → row quantity 1 x 12 + 5 = 17, stock 60 -> 43', { tag: ['@TC_GRBI_155', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'no QA item has two units (PCS / BOX with conversion 12 or 15); Multi Unit Required In Sale is one-way, and the unit-2 quantity cell of the sale grid was never recorded');
  app.meta({ id: 'TC_GRBI_155', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: Multi Unit Required In Sale = Yes for this test (QA Grocery baseline already Yes; put back after it)
  await app.ensureSetting('Multi Unit Required In Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   add the two-unit item, enter unit-1 / unit-2 quantities
  //   row quantity 1 x 12 + 5 = 17, stock 60 -> 43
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
