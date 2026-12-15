// TC_GRBI_229: Ask Party in Retail Billing = Don't Ask is respected after save (regression MB-30812)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, retail-billing, settings, regression, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Ask Party in Retail Billing changed from Ask to Don't Ask, Esc -> Save -> refresh
//   - Manual steps: Sale > Bill (+) twice (new bill after a saved bill)
//   - KB: support:MB-30812 / jira:MBC-5849 (Don't Ask selected but party ledger name still asked), careportal:303052
// Expected:
//   - The party ledger window does not open on either bill
// Destructive: yes
// spec-hash: 9643af47b7b6ab29
import { test, expect } from '../../lib/fixtures';

test('Ask Party in Retail Billing = Don\'t Ask is respected after save (regression MB… → in QA Grocery → save → The party ledger window does not open on either bill', { tag: ['@TC_GRBI_229', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_229', createsData: true });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Sale Bill Setting (gear on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Ask Party in Retail Billing = Ask
  await app.select('#txtaskpartyinretailbilling', 'Ask');
  await app.sleep(2);
  await app.assertValue('#txtaskpartyinretailbilling', 'Ask');
  await app.press('Escape');
  await app.sleep(3);
  // Sale Bill Setting (gear on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Ask Party in Retail Billing = Don't Ask
  await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask');
  await app.sleep(2);
  await app.assertValue('#txtaskpartyinretailbilling', 'Don\'t Ask');
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.sleep(3);
  // No party window on bill 1
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Select Party"]');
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
  await app.press('1');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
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
  await app.screenshot('TC_GRBI_229_bill1');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  await app.sleep(2);
  // Next bill opened after save: no party window
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Select Party"]');
  await app.screenshot('TC_GRBI_229_bill2');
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
