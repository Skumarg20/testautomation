// TC_GRBI_325: Item scheme Free Same Item 5+1 adds the free quantity automatically on a grocery sale bill
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Sales Promotions = Yes; Free Quantity Required in Sale = Yes
//   - Data: active scheme 'Salt 5+1' (Item, Basis '>=', From 5, PCS, Free Same Item 1); Tata Salt 1kg rate 28.00, stock 50
//   - Manual steps: Sale > Bill -> Create -> Cash party -> add Tata Salt 1kg qty 5
//   - KB: careportal:309430 ('scheme is automatically applied to the selected item... Free Same Item'); KBM 6.2
// Expected:
//   - Free = 1 on the line without pressing Load Scheme
//   - Amount = 5 x 28.00 = 140.00 (free quantity not charged)
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Item scheme Free Same Item 5+1 → Sales Promotions + Free Quantity = Yes → \'Salt 5+1\' → Tata Salt 1kg qty 5 → Free 1 without Load Scheme, Amount 140.00', { tag: ['@TC_GRBI_325', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_325', createsData: false });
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
  //   Sales Promotions + Free Quantity = Yes → 'Salt 5+1' → Tata Salt 1kg qty 5 → Free 1 without Load Scheme, Amount 140.00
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
