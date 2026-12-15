// TC_GRBI_346: Bill Value slab Free Item adds the free item with 'Scheme Free Item Applied!'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: scheme 'Bill 1000 Free Sugar' (Bill Value, From 1000 To 1499, Free Item 'Sugar 1kg' qty 1); stock of Sugar 1kg = 20
//   - Manual steps: Sale bill with items worth 1200.00 -> Load Scheme -> green Action -> Save
//   - KB: careportal:309434 ('Free Item offer type is applied when the bill value reaches the defined amount'; message 'Scheme Free Item Applied!'; 'The corresponding free quantity is automatically added')
// Expected:
//   - Message 'Scheme Free Item Applied!'
//   - A Sugar 1kg line with free qty 1 is added; bill value stays 1200.00
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Bill Value slab free item → bill 1200 → Load Scheme → green Action → \'Scheme Free Item Applied!\', Sugar 1kg free 1, value stays 1200.00', { tag: ['@TC_GRBI_346', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_346', createsData: false });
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
  //   bill 1200 → Load Scheme → green Action → 'Scheme Free Item Applied!', Sugar 1kg free 1, value stays 1200.00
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
