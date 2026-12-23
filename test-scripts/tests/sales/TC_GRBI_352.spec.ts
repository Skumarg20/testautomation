// TC_GRBI_352: Buy X Get Y Free on Company - cheapest item becomes free (10 qty -> 1 free)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: Buy X Get Y Free, Criteria Company = 'Haldiram', Basis '>=', No of Item 6, Free 1, offer Cheapest; items Bhujia 200g (60.00), Navratan 200g (55.00), Moong Dal 200g (50.00)
//   - Manual steps: Sale bill -> Bhujia qty 3, Navratan qty 2, Moong Dal qty 5 (total 10)
//   - Open question: the careportal text gives the bill (5+3+2 = 10 -> 1 free; 12 -> 2; 24 -> 4) but not the scheme values; 6 + 1 is inferred from those numbers
//   - KB: careportal:309439 ('total triggered quantity 10... adjusts the grid to 4 sale qty and 1 free qty... selected as the free item because it has the lowest price')
// Expected:
//   - Moong Dal line becomes 4 sale qty + 1 free qty (cheapest item)
//   - Bill value = 3 x 60 + 2 x 55 + 4 x 50 = 490.00
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Buy X Get Y Free cheapest → Haldiram items 3 + 2 + 5 → Moong Dal 4 sale + 1 free, bill 490.00', { tag: ['@TC_GRBI_352', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_352', createsData: false });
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
  //   Haldiram items 3 + 2 + 5 → Moong Dal 4 sale + 1 free, bill 490.00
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
