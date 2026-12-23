// TC_GRBI_262: Bill wise Fraction Rs 100 = 1 point: Rs 250 bill earns 2.5 points, or 3 with Point Round Off = Auto
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; setup Bill wise, Fraction, Rs. 100, Point 1, Point Round Off = No, then Auto
//   - Data: a customer with mobile number (customer ledger/patient record) and 0 points; items worth 250.00 at GST 0 %
//   - Manual steps: Sale > Bill -> select the customer -> add items -> read 'Loyalty Point Earned' -> Save; repeat with Round Off = Auto
//   - KB: 11-payment-outstanding-and-ledger.md CALC-LP-01 (points = point * total / rate; round to 0 dp when pointRoundOff == 1 else 2 dp), requirement 66b80b17 AC-01.2 (Rs 100 / 1 point: a bill of Rs 250 earns 2.5 points, or 3 if round off is Yes), Loyalty_Program_v1.0.docx#2.2 (Point Round Off Auto/No)
// Expected:
//   - Round Off No: Loyalty Point Earned = 2.50 and the customer's balance becomes 2.50 after save
//   - Round Off Auto: Loyalty Point Earned = 3
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Loyalty Fraction → Rs 100 = 1 point → Rs 250 bill → 2.50 points (Round Off No), 3 with Round Off Auto', { tag: ['@TC_GRBI_262', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded');
  app.meta({ id: 'TC_GRBI_262', createsData: false });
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
  //   Rs 100 = 1 point → Rs 250 bill → 2.50 points (Round Off No), 3 with Round Off Auto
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
