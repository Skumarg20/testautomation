// TC_GRBI_279: Redeem value equal to or above the bill value is refused with the bill value in the message
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; Point Redeem Rate = 1; no min/max limits
//   - Data: a customer with 500 points; bill of 300.00
//   - Manual steps: Redeem -> 'No.' -> 300; then 299
//   - Open question: exact text of AlertMsg.pointsInRsLessThenInvoicevalue
//   - KB: pos-counter-sale.md 6.2 (redeem amount < bill value), Loyaltypoint.component.ts:220-246 (Alert(Warning, AlertMsg.pointsInRsLessThenInvoicevalue + ' ' + finalamount); setZero), requirement 66b80b17 ('Redeem value >= bill value -> Refuse, followed by the bill value')
// Expected:
//   - 300 points (Rs 300 = bill): warning ending with 300 and values reset to 0
//   - 299 points: accepted, invoice value 1.00
// Sources: 11-payment-outstanding-and-ledger.md CALC-LP / C4-C9, Loyalty_Program_v1.0.docx (from the case); TC_GRBI_267 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Redeem value >= bill value → 300 points on a 300 bill refused → 299 accepted, invoice 1.00', { tag: ['@TC_GRBI_279', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Loyalty Management = No in every QA company and no Loyalty Setup, customer with mobile number and points, or redeem ledger exists in the QA data; the Loyalty Setup screen and the bill\'s points / Redeem controls were never recorded');
  app.meta({ id: 'TC_GRBI_279', createsData: false });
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
  //   300 points on a 300 bill refused → 299 accepted, invoice 1.00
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
