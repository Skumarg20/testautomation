// TC_GRBI_274: Redeem more points than available: 'Redeem point should less then total earned points.'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; no min/max limits
//   - Data: a customer with 50 points; bill of 1,000.00
//   - Manual steps: Sale > Bill -> customer -> items -> Redeem -> 'No.' -> 60
//   - KB: 11-payment-outstanding-and-ledger.md C4/C5/C6 (points <= available, redeemPointLessThenAvaliable), requirement 66b80b17 messages table ('Redeem point should less then total earned points.' existing), Loyaltypoint.component.ts onChangePointType (setZero after alert)
// Expected:
//   - Warning 'Redeem point should less then total earned points.' and the redeem values are reset to 0
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Redeem more than available → 50 points, redeem 60 → \'Redeem point should less then total earned points.\' and values reset', { tag: ['@TC_GRBI_274', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded');
  app.meta({ id: 'TC_GRBI_274', createsData: false });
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
  //   50 points, redeem 60 → 'Redeem point should less then total earned points.' and values reset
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
