// TC_GRBI_359: Two schemes on the same item - which one is applied
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: active 'Salt 5+1' (Free Same Item) and 'Salt 5% Off' ((Same) Discount % 5, '>=' 5) on Tata Salt 1kg, same dates
//   - Manual steps: Sale bill -> Tata Salt qty 5 -> Load Scheme
//   - Open question: the KB has no priority field or rule for overlapping schemes; record which scheme gets the green tick and whether both apply. Re-check 2026-11-17: the Scheme_Management_v1.0.2.docx#1.5 screenshot shows a 'Priority: 1' field on the scheme form, but no rule for overlapping schemes was found.
//   - KB: careportal:309439 ('The green tick indicates which scheme is applied'); KBM 6.2 (no priority field among the documented fields)
// Expected:
//   - Only one scheme is applied and Load Scheme shows which one (record the rule)
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Two schemes on one item → \'Salt 5+1\' and \'Salt 5% Off\' → qty 5 → Load Scheme → only one applied (record which)', { tag: ['@TC_GRBI_359', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts); the case is unverified (open question in the case)');
  app.meta({ id: 'TC_GRBI_359', createsData: false });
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
  //   'Salt 5+1' and 'Salt 5% Off' → qty 5 → Load Scheme → only one applied (record which)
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
