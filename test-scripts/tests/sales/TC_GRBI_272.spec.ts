// TC_GRBI_272: Redeem 10 points at redeem rate 10: Rs 100 is posted as a negative Loyalty Point Redeem expense
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; setup Point Redeem Rate = 10, Point Redeem Ledger = the redeem ledger; MinimumLimit 0, MinimumPointsReq 0, MaximumPointsAvail 0, otpRequired 0
//   - Data: a customer with 120 points; items worth 3,000.00 at GST 0 %
//   - Manual steps: Sale > Bill -> customer -> items -> Redeem -> Point Type 'No.' -> 10 -> tick Redeemed -> OK -> Save -> open the ledger of the redeem ledger
//   - KB: 11-payment-outstanding-and-ledger.md C4/C5/C6 (rupee value = points * pointRedeemRate) and C9 (LoyaltyExpense adds an additional-expense row for ledger fixedID 54 LoyaltyPointRedeem with amount = -pointInRs), Loyalty.businesslogic.ts LoyaltyExpense :155-186, Loyalty_Program_v1.0.docx#3.4 (Redeem 10 points at INR 10 deducts Rs. 100)
// Expected:
//   - Point in Rs = 100.00; the expense grid shows the Loyalty Point Redeem row -100.00 and the invoice value is 2,900.00
//   - The redeem ledger is posted 100.00 for this bill; the customer's balance = 120 - 10 + points earned on this bill
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Redeem 10 points at rate 10 → customer 120 points, bill 3000 → Loyalty Point Redeem row -100.00, invoice 2900.00', { tag: ['@TC_GRBI_272', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded');
  app.meta({ id: 'TC_GRBI_272', createsData: false });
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
  //   customer 120 points, bill 3000 → Loyalty Point Redeem row -100.00, invoice 2900.00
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
