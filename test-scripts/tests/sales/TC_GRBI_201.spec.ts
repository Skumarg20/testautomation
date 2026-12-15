// TC_GRBI_201: POS cash bill: cash tender below the bill amount is refused with the tender amount message
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > POS? = Yes; Mode of Payment required in Sale (CR 2368) = Yes
//   - Data: POS bill of 500.00 on the Cash ledger
//   - Manual steps: Save -> in Mode of Payment enter Cash 400 -> SAVE
//   - KB: pos-counter-sale.md 5.2 onsave step 2 (accountfixedid == 6 and sum < bill -> AlertMsg.TotalPayment, global.ts:19386), 12-import-and-payment-modes.md J8
// Expected:
//   - Alert 'In cash bill, Tender Amount Should not be less than Billing Amount' and the bill is not saved
// Sources: pos-counter-sale.md (from the case); TC_GRBI_185/205 (POS, not run), TC_CSAL_066 (cash tender message in Sale Bill, passed), TC_CSAL_144
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS cash tender below the bill → Mode of Payment required = Yes → save → Cash 400 on a 500 bill → \'In cash bill, Tender Amount Should not be less than Billing Amount\', not saved', { tag: ['@TC_GRBI_201', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_201', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: POS? = Yes for this test (one-way: the library never turns it on, so the test is SKIPPED until a QA company with POS has been made; put back after it)
  await app.ensureSetting('POS? = Yes');
  // Control Room: Mode of Payment required in Sale = Yes for this test (QA Grocery baseline Yes; put back after it)
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  await app.clickText('QA_Item_GST12', { note: 'Pick QA_Item_GST12 from the item list on the right' });
  // Save opens Mode of Payment
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Not established (see the fixme reason):
  //   Mode of Payment required = Yes → save → Cash 400 on a 500 bill → 'In cash bill, Tender Amount Should not be less than Billing Amount', not saved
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
