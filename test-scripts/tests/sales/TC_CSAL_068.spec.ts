// TC_CSAL_068: Credit bill with part payment - outstanding balance = total - received, due date = bill date + credit days
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, payment, outstanding, passed
// Preconditions:
//   - Data: party QA_Party1 with Credit Days 15
//   - Manual steps: bill 1000 -> Mode of Payment: Cash 300 -> Save -> Party wise Outstanding
//   - KB: sales-purchase/14 INT-20
//   - Data: ledger QA_Party_Cr15 (Sundry Debtors, Credit Days 15) created once in QA Automobile; the steps save a sale bill of 1,000.00 (QA_Item_GST12 10 x 100) with Cash 300 in Mode Of Payment and delete it at the end
//   - Settings: Mode of Payment required in Sale = Yes
// Expected:
//   - Outstanding bill 1000.00, received 300.00, balance 700.00, due date = bill date + 15 days
//   - Bill list payment status shows Partial
// Destructive: yes
// spec-hash: 6e2596546f539094
import { test, expect } from '../../lib/fixtures';

test('Credit bill with part payment - outstanding balance = total - received, due dat… → in QA Automobile → pick QA_Party_Cr15 → save → Outstanding bill 1000.00, received 300.00, balance 700.00, due date =…', { tag: ['@TC_CSAL_068', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_068', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Sale Bill (Alt+N)
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Party_Cr15
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Cr15', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Cr15"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Party Name');
  // Party QA_Party_Cr15
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Cr15');
  // Product cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  // Qty cell ready
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 10
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Save
  await app.press('F10');
  // Mode Of Payment opens
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Cash received 300
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '300', { insideModal: true });
  await app.press('Enter', { target: '.modal.show #txt-amount-0 >> nth=0' });
  await app.sleep(1);
  // SAVE in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // Saved; Print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(2.5);
  // Close the party list of the next bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Sale bill list (Alt+M)
  await app.press('Alt+m');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Bill list: payment status Partial
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Cr15"]][.//div[@col-id="totaliteminvoice" and contains(.,"1,000.00")]]//div[@col-id="Status" and normalize-space(.)="Partial"]');
  // Remember the bill no.
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Cr15"]][.//div[@col-id="totaliteminvoice" and contains(.,"1,000.00")]])[1]//div[@col-id="entryNo"]', 'bno');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Party Wise Outstanding (Alt+O)
  await app.press('Alt+o');
  await app.waitText('QA_Party_Cr15');
  await app.sleep(3);
  // QA_Party_Cr15
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_Party_Cr15"]');
  await app.sleep(1);
  // Open the bill-wise outstanding of the party
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(3);
  // Our bill, dated today
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="BillDate" and normalize-space(.)="{today}"]');
  // Bill amount 1000.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="BillAmt" and normalize-space(.)="1000.00"]');
  // Received (adjusted) 300
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="Adjustment" and starts-with(normalize-space(.),"300")]');
  // Balance 700
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="Outstanding" and starts-with(normalize-space(.),"700")]', { note: 'Balance 700' });
  // Due date = bill date + 15 credit days
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="BillNo" and normalize-space(.)="{ctx.bno}"]]//div[@col-id="DueDate" and normalize-space(.)="{today+15}"]');
  await app.screenshot('TC_CSAL_068_os');
  await app.cleanup(async () => {
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of the new blank form
    await app.press('Escape');
    await app.sleep(1.5);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Sale bill list (Alt+M)
    await app.press('Alt+m');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('GST Invoice List');
    await app.sleep(3);
    // Focus the test bill
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Cr15"]][.//div[@col-id="totaliteminvoice" and contains(.,"1,000.00")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Focused row is the test bill
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Cr15"]]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Cr15"]][.//div[@col-id="totaliteminvoice" and contains(.,"1,000.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Bill No.');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test bill deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Cr15"]][.//div[@col-id="totaliteminvoice" and contains(.,"1,000.00")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
