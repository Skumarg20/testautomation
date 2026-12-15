// TC_GRBI_158: Volume discount per unit with 'Calculate volume discount in' = 2nd unit uses only the unit-1 part
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Multi unit on, 2 units; Calculate volume discount in (2325) >= 1; volume discount mode A (per unit)
//   - Data: item conversion 15; volume discount 2 per unit
//   - Manual steps: Sale > Bill -> add item -> 1 (unit-1) + 10 (unit-2), total quantity 25
//   - KB: transaction-flow.md 7ac section 2 (VolumeDisPerunit returns unitFromEnteredValue, the unit-1 part, when multi unit on, noOfUnitRequired >= 2 and 2325 >= 1; example 1:15, 1 + 10 gives 1 not 25); registry 2325 (0-1st Unit ... 4-5th unit)
// Expected:
//   - Volume discount = 2 x 1 = 2.00
// Sources: 06-calculation-engine.md CALC-002, 09 doc 2.7 (from the case); TC_CSAL_144 (QA Grocery multi unit qty cell)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Volume discount per unit with \'Calculate volume discount in\' = 2nd unit → 1 + 10 (conversion 15) → Volume discount 2 x 1 = 2.00', { tag: ['@TC_GRBI_158', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'no QA item has two units (PCS / BOX with conversion 12 or 15); Multi Unit Required In Sale is one-way, and the unit-2 quantity cell of the sale grid was never recorded');
  app.meta({ id: 'TC_GRBI_158', createsData: false });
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
  //   Volume discount 2 x 1 = 2.00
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
