// TC_GRBI_281: Change customer after redeeming: the redeem row is removed without deleting other expense rows (INT-31)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; Point Redeem Rate = 1
//   - Data: customer A with 100 points, customer B with 0 points; additional expense ledger 'Freight'
//   - Manual steps: Sale > Bill -> customer A -> items 1,000.00 -> Redeem 50 -> add Freight 40.00 in the expense grid after the redeem row -> change customer to B -> read the expense grid and total
//   - KB: 14-cross-feature-interactions.md INT-31 (Loyalty Redemption x Additional Expenses: LoyalityexpensesRemove removes the redemption row with gridDataAd.splice(rowindex.rowIndex) (no delete count), which removes that row AND every row after it), processout.transaction.component.ts onRedeemPoints
// Expected:
//   - The Loyalty Point Redeem row (-50.00) is removed and the Freight row 40.00 stays; invoice value = 1,040.00
//   - No points of customer A are redeemed when the bill is saved for customer B
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Change customer after redeeming (INT-31) → redeem 50 + Freight 40 → change customer → redeem row removed, Freight kept, invoice 1040.00', { tag: ['@TC_GRBI_281', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded');
  app.meta({ id: 'TC_GRBI_281', createsData: false });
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
  //   redeem 50 + Freight 40 → change customer → redeem row removed, Freight kept, invoice 1040.00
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
