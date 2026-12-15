// TC_GRBI_370: POS bill applies the item scheme free quantity for a Grocery company
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > POS? = Yes; Sales Promotions = Yes; Free Quantity Required in Sale = Yes
//   - Data: scheme 'Salt 5+1'
//   - Manual steps: Sale > POS -> scan Tata Salt 1kg 5 times (or qty 5) -> F10 Save
//   - Open question: the KB says the POS flow has an optional scheme step and that the automatic free scheme is skipped only for chemist; confirm sales promotions (not only batch free schemes) apply in POS. Re-check 2026-11-17: no POS-specific KB source (hits on Net Scheme / free qty settings only).
//   - KB: pos-counter-sale.md 11 (POS lifecycle 'Optional: patient, MR, scheme, loyalty redeem modal'); transaction-flow.md 7ac 6 (template.pos.decimalformat.ts:723 - no automatic free scheme only when isChemist)
// Expected:
//   - POS line shows qty 5 and free 1; bill value 140.00
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS item scheme → \'Salt 5+1\' → POS qty 5 → free 1, bill 140.00', { tag: ['@TC_GRBI_370', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts); POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_370', createsData: false });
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
  //   'Salt 5+1' → POS qty 5 → free 1, bill 140.00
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
