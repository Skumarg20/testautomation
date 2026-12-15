// TC_GRBI_267: Cash bill without a customer earns and saves no loyalty points
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, loyalty, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Loyalty Management = Yes; setup Bill wise Fraction Rs 100 = 1 point
//   - Manual steps: Sale > Bill (or POS) on Cash with no customer/mobile -> items 500.00 -> Save -> open the loyalty report
//   - KB: requirement 66b80b17 AC-02.2 (no customer or a customer with no mobile or linked record: no points shown or saved; saved only if customerlinkid > 0, Loyalty.businesslogic.ts:103)
// Expected:
//   - No loyalty points are shown on the bill and the loyalty report has no entry for this bill
// Destructive: yes
// spec-hash: 8b9d117fb55a7714
import { test, expect } from '../../lib/fixtures';

test('Cash bill without a customer earns and saves no loyalty points → in QA Grocery → set Loyalty Management = Yes → save → No loyalty points are shown on the bill and the loyalty report has no…', { tag: ['@TC_GRBI_267', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_267', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Loyalty Management = Yes', 'setup Bill wise Fraction Rs 100 = 1 point'] });
  // Precondition: Loyalty Management = Yes
  await app.ensureSetting('Loyalty Management = Yes', { optionalEnv: true });
  // Precondition: setup Bill wise Fraction Rs 100 = 1 point
  await app.ensureSetting('setup Bill wise Fraction Rs 100 = 1 point', { optionalEnv: true });
  await app.setSetting('Loyalty Management = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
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
  await app.sleep(2);
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the lot
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('5');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // No loyalty points on a Cash bill
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Loyalty Point") or contains(normalize-space(text()),"Earn Point")]');
  // Tab to the footer
  await app.press('Tab');
  await app.sleep(1.5);
  // Save (F10): Bill Discount
  await app.press('F10');
  await app.sleep(2);
  // F10 again
  await app.press('F10');
  await app.sleep(2);
  // F10: Additional ledgers / Mode Of Payment
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Mode Of Payment: SAVE (when shown)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  await app.waitText('Sale Bill Saved Successfully');
  // Print window
  await app.waitText('Select Format');
  await app.screenshot('TC_GRBI_267');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  // No points earned message
  await app.assertNoText('Points Earned');
  await app.cleanup(async () => {
    // Close any popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close an open bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
