// TC_GRBI_186: POS bill discount 5 % on goods of Rs 1,000 reduces the bill to Rs 950
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > POS? = Yes, round off in sale = No
//   - Data: items worth 1,000.00 (GST 0 %)
//   - Manual steps: Open POS -> add items -> bill discount % = 5 -> Save
//   - KB: blast-radius Component__Transaction-part4.md PosCalculation.applyBillDiscount (Pos.businesslogic.ts:648, called from pos.component UpdateAmount :2352/:2354), pos-counter-sale.md 3.2 (billDiscountInPercent/Amount controls default '0.00'), 07-discount-hierarchy.md 2.4
// Expected:
//   - Bill discount = 50.00 and the invoice value = 950.00
//   - Entering the discount as amount 50 gives the same total
// Sources: pos-counter-sale.md (from the case); TC_GRBI_185/205 (POS, not run), TC_CSAL_066 (cash tender message in Sale Bill, passed), TC_CSAL_144
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS bill discount → items worth 1000 → bill discount 5 % → discount 50.00, invoice 950.00; amount 50 gives the same', { tag: ['@TC_GRBI_186', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_186', createsData: false });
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
  //   items worth 1000 → bill discount 5 % → discount 50.00, invoice 950.00; amount 50 gives the same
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
