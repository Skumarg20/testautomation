// TC_GRBI_268: POS shows points earned and recalculates them after item add, discount edit and customer selection
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > POS? = Yes; Loyalty Management = Yes; setup Bill wise Fraction Rs 100 = 1 point, round off No
//   - Data: a customer (mobile) with 40 points; items of 300.00 and 200.00
//   - Manual steps: POS -> select the customer -> add 300.00 item -> add 200.00 item -> apply 10 % discount -> Save
//   - KB: pos-counter-sale.md 6.1 (GET LoyalityPoints/GetLoyalitySetup; calLoyalityPoints called after each item add :2158, on discount edit :3157 and on patient selection :4337), 6.3 (saveLoyalityPoints after BillSales/Save, POST LoyalityPoints/Save with pointApplibleFor 1 for POS)
// Expected:
//   - After the first item: 3.00 points; after the second: 5.00; after 10 % discount (450.00): 4.50
//   - After save the customer's balance is 44.50
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS loyalty points → customer with 40 points → items 300 + 200 → 10 % discount → points 3.00, 5.00, 4.50 → balance 44.50', { tag: ['@TC_GRBI_268', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded; POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_268', createsData: false });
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
  //   customer with 40 points → items 300 + 200 → 10 % discount → points 3.00, 5.00, 4.50 → balance 44.50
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
