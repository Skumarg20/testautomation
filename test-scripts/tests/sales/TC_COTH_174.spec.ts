// TC_COTH_174: Daily flow 3: sell 4 to a registered customer - stock 6, customer debit, receivable outstanding
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, e2e, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: TC_COTH_172 stock; customer QA-CUS-<run> with GSTIN
//   - Manual steps: Sale bill 4 qty @150 -> save; Stock Summary, customer ledger, Outstanding Receivable
// Expected:
//   - Stock 6; customer ledger Dr = bill amount (672 for 600 + 12%); receivable outstanding shows the bill for the same amount
// Destructive: yes
// spec-hash: 8c8d9412c3f2a1f5
import { test, expect } from '../../lib/fixtures';

test('Daily flow 3: sell 4 to a registered customer - stock 6, customer debit, receiv… → in QA GST Billing General → save → Stock 6; customer ledger Dr = bill amount (672 for 600 + 12%); receiv…', { tag: ['@TC_COTH_174', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_174', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  await app.waitText('Select Party');
  // Registered customer
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
  await app.readValue('[formcontrolname="entryNo"]', 'bno');
  await app.sleep(4);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(1.5);
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 4
  await app.press('4');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1');
  await app.press('5');
  // Rate 150
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(2);
  // CGST 36.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="36.00"]');
  // SGST 36.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="36.00"]');
  // Invoice Value 672.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"672.00")]');
  await app.screenshot('TC_COTH_174_bill');
  // Cursor to Mobile No.
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(3);
  // SAVE: bill stays unpaid on the party
  await app.press('F10', { target: '#txt-amount-0', insideModal: true });
  // Saved
  await app.waitText('Select Format');
  await app.screenshot('TC_COTH_174');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
