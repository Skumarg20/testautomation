// TC_GRBI_330: Item scheme Free Different Item adds the free item as a separate line
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: scheme 'Atta 10kg + Salt' (Item 'Aashirvaad Atta 10kg', Basis '>=', From 1, Unit PCS, Offer Type Free Diff Item -> Tata Salt 1kg qty 1)
//   - Manual steps: Sale bill -> Aashirvaad Atta 10kg qty 1
//   - KB: careportal:309430 ('free different item is automatically added to the bill according to the scheme configuration'); KBM 6.2 (free items per row for offer types 1, 2, 5, 6)
// Expected:
//   - A Tata Salt 1kg line with free quantity 1 is added automatically; it carries no charge
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Free Different Item → \'Atta 10kg + Salt\' → Aashirvaad Atta 10kg qty 1 → Tata Salt 1kg line with free 1, no charge', { tag: ['@TC_GRBI_330', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_330', createsData: false });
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
  //   'Atta 10kg + Salt' → Aashirvaad Atta 10kg qty 1 → Tata Salt 1kg line with free 1, no charge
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
