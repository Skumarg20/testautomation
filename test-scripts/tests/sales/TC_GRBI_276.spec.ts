// TC_GRBI_276: Redeem on a bill below Minimum Amount (MinimumLimit) is refused with the minimum amount shown
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; setup Minimum Amount (MinimumLimit) = 500
//   - Data: a customer with 100 points; bills of 499.00 and 500.00
//   - Manual steps: Sale > Bill 499.00 -> Redeem -> 10; then bill 500.00 -> Redeem -> 10
//   - Open question: exact text of AlertMsg.CannotRedeempoints (the KB gives only the key, followed by the amount)
//   - KB: pos-counter-sale.md 6.2 (first check: bill value >= MinimumLimit), 11-payment-outstanding-and-ledger.md C4 (AlertMsg.CannotRedeempoints), requirement 66b80b17 ('Bill below Minimum Amount -> Refuse, existing CannotRedeempoints text, followed by the amount')
// Expected:
//   - 499.00: warning (CannotRedeempoints text followed by 500) and nothing is redeemed
//   - 500.00: 10 points are redeemed
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Redeem below Minimum Amount 500 → bill 499 refused (amount shown) → bill 500: 10 points redeemed', { tag: ['@TC_GRBI_276', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded');
  app.meta({ id: 'TC_GRBI_276', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  // Control Room: Loyalty Management = Yes for this test (loyalty points on the bill; put back after it)
  await app.ensureSetting('Loyalty Management = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   bill 499 refused (amount shown) → bill 500: 10 points redeemed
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
