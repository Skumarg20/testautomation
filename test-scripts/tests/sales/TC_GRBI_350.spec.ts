// TC_GRBI_350: Combo offer applies only when all combo items and quantities are on the bill
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: Combo Offer - Free/Discount 'Breakfast Combo': Bread 400g x1 + Amul Butter 100g x1 -> Free Item Jam 100g x1
//   - Manual steps: Sale bill -> Bread qty 1 -> Load Scheme (combo incomplete) -> add Amul Butter qty 1 -> Load Scheme -> eye button -> green tick
//   - KB: careportal:309436 ('Free Item offer type is applied when the bill item and its quantity match the created scheme'; eye button; green tick; 'Scheme Free Item Applied!')
// Expected:
//   - With only Bread the combo is not applicable
//   - With both items: eye shows the combo details, green tick gives 'Scheme Free Item Applied!' and adds Jam 100g free qty 1
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Combo offer → Bread only: not applicable → + Amul Butter → Load Scheme → green tick → \'Scheme Free Item Applied!\', Jam 100g free 1', { tag: ['@TC_GRBI_350', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_350', createsData: false });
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
  //   Bread only: not applicable → + Amul Butter → Load Scheme → green tick → 'Scheme Free Item Applied!', Jam 100g free 1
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
