// TC_CSAL_127: POS - mode of payment of the previous bill is not carried to the next bill
// Source YAML: test-cases/trades/common_sale.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: series flagged to skip the payment window
//   - Manual steps: POS bill 1 with UPI payment -> save; POS bill 2 -> save -> check bill 2 payment
//   - KB: pos-counter-sale.md 12 D17 (Voucherdata not reset - static inference); jira:MBC-3661, jira:MBC-4733 (re-checked)
//   - Open question: re-checked KB - jira:MBC-3661 (series-wise MOP window) and MBC-4733 (MOP missing on modify) do not mention the previous bill's payment carrying over; D17 is still a static inference.
// Expected:
//   - Bill 2 has no payment from bill 1
// Sources: pos-counter-sale.md 12 D17 (from the case); TC_GRBI_205 (POS MOP, not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS payment not carried over → POS bill 1 paid by UPI → save → POS bill 2 → save → bill 2 has no payment from bill 1', { tag: ['@TC_CSAL_127', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts); the case is unverified (static inference D17) and needs a series flagged to skip the payment window');
  app.meta({ id: 'TC_CSAL_127', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: POS? = Yes for this test (one-way: the library never turns it on, so the test is SKIPPED until a QA company with POS has been made; put back after it)
  await app.ensureSetting('POS? = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  // Not established (see the fixme reason):
  //   bill 1: item, F10, Mode Of Payment UPI row, SAVE
  //   bill 2: item, F10, Mode Of Payment shows no UPI amount from bill 1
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
