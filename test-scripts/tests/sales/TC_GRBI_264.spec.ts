// TC_GRBI_264: Bill wise Range of Amount: Rs 750 bill in band 501-1000 earns that band's points
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; setup Bill wise, Range of Amount: 0-500 = 5 points, 501-1000 = 12 points
//   - Data: a customer with mobile number; items worth 750.00
//   - Manual steps: Sale > Bill -> customer -> items -> read points -> Save
//   - KB: 11-payment-outstanding-and-ledger.md CALC-LP-02 (first band where round(total) + pointInRs is within [LoyalityFrom, LoyalityTo] gives LoyalityPoint), Loyalty_Program_v1.0.docx#2.2 (Bill Amount ranges, e.g. INR 500-1000 = 30 points)
// Expected:
//   - Loyalty Point Earned = 12; a bill of 400.00 earns 5
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Loyalty Range of Amount → 0-500 = 5, 501-1000 = 12 → Rs 750 bill → 12 points; Rs 400 → 5', { tag: ['@TC_GRBI_264', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded');
  app.meta({ id: 'TC_GRBI_264', createsData: false });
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
  //   0-500 = 5, 501-1000 = 12 → Rs 750 bill → 12 points; Rs 400 → 5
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
