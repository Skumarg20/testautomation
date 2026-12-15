// TC_GRBI_283: Loyalty Less In Return = Yes: sale return against the bill reverses the earned points (capped)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; Loyalty Less In Return (CR 4604) = Yes (default F); setup Bill wise Fraction Rs 100 = 1 point
//   - Data: a customer whose bill B1 of 1,000.00 earned 10 points (balance 10)
//   - Manual steps: Sale > Return -> customer -> load items from B1 (last bill popup) -> return 400.00 -> Save; then return the remaining 600.00
//   - KB: 11-payment-outstanding-and-ledger.md C8 / CALC-LP-06 (Sale Return Credit Note with 4604 T and linked original bills: earned points negative, capped at the original bill's earned points; pointsEarned * -1 in fraction method), registry 4604 'Loyalty Less In Return' (default F), SUB_BRIEF (editor loads points for Sale Return Credit Note with 4604 = T)
// Expected:
//   - First return: -4 points, balance 6
//   - Second return: -6 points, balance 0; the total reversed never exceeds the 10 points earned on B1
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Loyalty Less In Return = Yes → return 400 of a 1000 bill (10 points) → -4 points, balance 6 → return 600 → balance 0', { tag: ['@TC_GRBI_283', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded');
  app.meta({ id: 'TC_GRBI_283', createsData: false });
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
  //   return 400 of a 1000 bill (10 points) → -4 points, balance 6 → return 600 → balance 0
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
