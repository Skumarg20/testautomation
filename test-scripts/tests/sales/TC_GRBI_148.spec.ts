// TC_GRBI_148: Rate in Unit in Sale = Unit2: box rate 600 with conversion 12 bills each piece at 50
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Multi Unit Required In Sale = Yes, No. of unit required = 2, Rate in Unit in Sale? (2353) = 1 (Unit2)
//   - Data: item BISCUIT, units PCS and BOX with conversion 12, sale rate (salePurchaseRate) 600
//   - Manual steps: Sale > Bill -> add item -> enter 18 pieces
//   - KB: 06-calculation-engine.md CALC-002 / calculation-catalog BR-C01 (multiunitBaseSR: rate / MultiUnits[0] conversion when isMultiUnitOn T, noOfUnitRequired 2, rateInUnit 1); Helper.services.ts:15269-15316
// Expected:
//   - Rate used = 600 / 12 = 50.00
//   - Amount = 18 x 50 = 900.00
// Sources: 06-calculation-engine.md CALC-002, 09 doc 2.7 (from the case); TC_CSAL_144 (QA Grocery multi unit qty cell)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Rate in Unit = Unit2 → box rate 600, conversion 12 → 18 pieces → Rate 600 / 12 = 50.00, Amount 18 x 50 = 900.00', { tag: ['@TC_GRBI_148', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'no QA item has two units (PCS / BOX with conversion 12 or 15); Multi Unit Required In Sale is one-way, and the unit-2 quantity cell of the sale grid was never recorded');
  app.meta({ id: 'TC_GRBI_148', createsData: false });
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
  //   Rate 600 / 12 = 50.00, Amount 18 x 50 = 900.00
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
