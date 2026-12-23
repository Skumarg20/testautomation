// TC_GRBI_356: Scheme outside its date range is not applied
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: scheme 'Salt 5+1' with applicability From = yesterday-10 To = yesterday
//   - Manual steps: Sale bill dated today -> Tata Salt 1kg qty 5; then change bill date to yesterday
//   - Open question: is applicability checked against the bill date or the system date? Re-check 2026-11-17: Scheme_Management_v1.0.3/1.0.7.docx only say the From date defaults to the system date and only current and future dates are allowed; bill date vs system date not stated.
//   - KB: SchemeApplicability table (fromdate, todate, fromtime, totime, daytype); GetAvaliableSchemes (SchemeMasterDAL.cs:650-825) reads SchemeApplicability; careportal:309439 ('specify the scheme applicability date range and time')
// Expected:
//   - Today: no free quantity; dated yesterday: Free 1 (if the bill date is used)
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Scheme outside its dates → \'Salt 5+1\' valid until yesterday → bill today qty 5 → no free', { tag: ['@TC_GRBI_356', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts); the case is unverified (open question in the case)');
  app.meta({ id: 'TC_GRBI_356', createsData: false });
  // Open the QA test company QA GST Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA GST Grocery');
  // Control Room: Sales Promotions = Yes for this test (schemes apply in sale; put back after it)
  await app.ensureSetting('Sales Promotions = Yes');
  // Control Room: Free Quantity Required in Sale = Yes for this test (Free column; put back after it)
  await app.ensureSetting('Free Quantity Required in Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   'Salt 5+1' valid until yesterday → bill today qty 5 → no free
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
