// TC_GRBI_188: POS round off: bill of Rs 999.60 is rounded to Rs 1,000 with a Round Off row of 0.40
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > POS? = Yes; Round off Required in Sale? = Auto (SaleRoundoff not 0)
//   - Data: items whose total is 999.60
//   - Manual steps: Open POS -> add items -> Save -> open the saved bill
//   - KB: pos-counter-sale.md 3.2 step 2 (SaleRoundoff != '0' -> roundofftax() on save), 08-tax-expenses-and-roundoff.md CALC-RND-01 (POS pos.component.ts:1438; Round Off row posted to ledger fixedID 28)
// Expected:
//   - Invoice value 1,000.00 with a Round Off expense row of +0.40
//   - Ledger: Round Off ledger is posted 0.40 for this bill
// Sources: pos-counter-sale.md (from the case); TC_GRBI_185/205 (POS, not run), TC_CSAL_066 (cash tender message in Sale Bill, passed), TC_CSAL_144
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS round off → Round off Required in Sale? = Auto → items worth 999.60 → save → invoice 1000.00 with Round Off +0.40', { tag: ['@TC_GRBI_188', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_188', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: POS? = Yes for this test (one-way: the library never turns it on, so the test is SKIPPED until a QA company with POS has been made; put back after it)
  await app.ensureSetting('POS? = Yes');
  // Control Room: Round off Required in Sale? = Auto for this test (QA baseline Auto; put back after it)
  await app.ensureSetting('Round off Required in Sale? = Auto');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  await app.clickText('QA_Item_GST12', { note: 'Pick QA_Item_GST12 from the item list on the right' });
  // Not established (see the fixme reason):
  //   Round off Required in Sale? = Auto → items worth 999.60 → save → invoice 1000.00 with Round Off +0.40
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
