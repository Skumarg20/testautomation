// TC_GRBI_156: Modify a multi unit sale bill: unit rows are replaced and stock re-adjusted
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: bill from TC_GRBI_B065 (17 pieces sold, stock 43)
//   - Manual steps: Sale > Bill list -> Modify -> change to 2 boxes 0 pieces -> Save
//   - KB: 09 doc 2.7 R13/R15 (SaleChallanBillMultiUnit soft-deleted and re-inserted on update when cus_isupdate, SaleChallanBill.cs:2729-2737)
// Expected:
//   - Bill quantity 24; stock becomes 60 - 24 = 36 pieces (3:0)
//   - Reopening the bill shows only the new unit split
// Sources: 06-calculation-engine.md CALC-002, 09 doc 2.7 (from the case); TC_CSAL_144 (QA Grocery multi unit qty cell)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Modify a multi unit bill → 17 pieces -> 2 boxes 0 pieces → save → quantity 24, stock 60 - 24 = 36, reopened bill shows only the new split', { tag: ['@TC_GRBI_156', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'no QA item has two units (PCS / BOX with conversion 12 or 15); Multi Unit Required In Sale is one-way, and the unit-2 quantity cell of the sale grid was never recorded');
  app.meta({ id: 'TC_GRBI_156', createsData: false });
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
  //   quantity 24, stock 60 - 24 = 36, reopened bill shows only the new split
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
