// TC_CSAL_072: Credit limit 'Follow Strictly' - breach blocks the bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, credit-limit, negative, passed
// Preconditions:
//   - Data: QA_Credit limit Rs 500, action Follow Strictly, balance 0
//   - Manual steps: bill of 600 -> Save
//   - KB: glossary 'credit limit' (2 follow strictly = alert, blocks); sales-purchase/11 CALC-PO-07
//   - Data: each run creates its own QA_ party (credit limit 500, Follow Strictly)
// Expected:
//   - Alert with the limit details; bill is not saved; a bill of 400 saves
// Destructive: yes
// spec-hash: f72b3e11af75ed87
import { test, expect } from '../../lib/fixtures';

test('Credit limit \'Follow Strictly\' - breach blocks the bill → in QA Mobile Trade → go to /dashboard → save → open Sale Bill → Alert with the limit details; bill is not saved; a bill of 400 saves', { tag: ['@TC_CSAL_072', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_072', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // New QA_ party, unique per run
  await app.fill('#txtlegername', '{{party_name}}');
  await app.readValue('#txtlegername', 'pty');
  await app.click('#ddlstation');
  // Station (required before the lower tabs switch)
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(1.5);
  // Credit Limit > + Add Details
  await app.click('xpath=//label[normalize-space()="Credit Limit"]/following::button[1]');
  await app.waitText('Credit Limit Action');
  await app.sleep(1);
  await app.click('#txtCreditLimit', { insideModal: true });
  // Credit Limit INR 500
  await app.fill('#txtCreditLimit', '500', { insideModal: true });
  // Credit Limit Action: Follow Strictly
  await app.select('#ddlCreditLimitAction', 'Follow Strictly');
  // Save the limit
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(2);
  // F10: save the party
  await app.press('F10');
  await app.sleep(1);
  await app.sleep(3);
  // Saved: the Create Party form is cleared for the next party (the party is found by name in the sale below)
  await app.assertValue('#txtlegername', '');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  await app.sleep(4);
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Space opens Select Party
  await app.press('Space', { note: 'Space opens Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Search the new party
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', '{ctx.pty}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="{ctx.pty}"]', { insideModal: true });
  await app.assertValue('[formcontrolname="ledgerName"]', '{ctx.pty}');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // QA_Item_GST12 (rate 100)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 6
  await app.press('6', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-quantity-0', '6');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate 100
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Value 600.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"600.00")]');
  // F10 (Bill Discount)
  await app.press('F10');
  await app.sleep(1.5);
  // F10 Save: bill 600 > limit 500
  await app.press('F10');
  // Credit Limit Alert
  await app.waitText('CREDIT LIMIT EXCEED');
  await app.screenshot('TC_CSAL_072_over');
  // Ok on the alert
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  // Follow Strictly: the 600 bill is not saved
  await app.assertNotVisible('xpath=//*[normalize-space()="Select Format"]');
  // Still on the unsaved 600.00 bill
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"600.00")]');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  await app.sleep(4);
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Space opens Select Party
  await app.press('Space', { note: 'Space opens Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Search the new party
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', '{ctx.pty}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="{ctx.pty}"]', { insideModal: true });
  await app.assertValue('[formcontrolname="ledgerName"]', '{ctx.pty}');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // QA_Item_GST12 (rate 100)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 4
  await app.press('4', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate 100
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Value 400.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"400.00")]');
  // F10: cursor goes to Bill Discount first (Ask Bill Discount is on)
  await app.press('F10');
  await app.sleep(1.5);
  // Save the 400 bill (within limit)
  await app.press('F10');
  // Toast: Sale Bill Saved Successfully!
  await app.waitText('Sale Bill Saved Successfully');
  // Print window opens after save
  await app.waitText('Select Format');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
  await app.screenshot('TC_CSAL_072');
});
