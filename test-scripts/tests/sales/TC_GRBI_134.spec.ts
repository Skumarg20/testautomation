// TC_GRBI_134: Loose item with Unit in Decimal = Y: qty 1.255 kg x rate 80 = 100.40
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: item 'Loose Sugar' Unit in Decimal = Y, rate 80, GST 0%
//   - Manual steps: Sale > Bill -> add item -> Qty 1.255 -> Save
//   - KB: careportal:308957 (Unit in Decimal = Y enables decimal quantity); transaction-flow.md 7ac section 7 (IsUnitInDecimal)
// Expected:
//   - Qty 1.255 accepted; Amount = 100.40
//   - Item stock reduces by 1.255
// Sources: careportal:308957 (from the case); TC_CSAL_144
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Loose item decimal quantity → item with Unit in Decimal = Y rate 80 → Qty 1.255 → save → Amount 100.40 and stock - 1.255', { tag: ['@TC_GRBI_134', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No QA item has Unit in Decimal ticked (QA_Item_GST12 etc. take whole quantities); \'Loose Sugar\' does not exist');
  app.meta({ id: 'TC_GRBI_134', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   add the loose item, Qty 1.255 in #txt-unitToEnteredValue-0, rate 80
  //   Amount 1.255 x 80 = 100.40; save; stock - 1.255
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
