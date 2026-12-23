// TC_CSAL_141: List shows bill no., date, party, payment status (Partial/Paid) and amount
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, list, passed
// Preconditions:
//   - Data: one fully paid and one part paid bill
//   - KB: careportal:303045
//   - Data: the steps save two QA_Party_Debtor sale bills of QA_Item_GST5 (150.00 paid 150 cash; 200.00 paid 80 cash) and delete both at the end
//   - Settings: Mode of Payment required in Sale = Yes (QA Automobile)
// Expected:
//   - Columns present; statuses Paid and Partial shown correctly
// Destructive: yes
// spec-hash: e6dc2cbde69a1b01
import { test, expect } from '../../lib/fixtures';

test('List shows bill no., date, party, payment status (Partial/Paid) and amount → in QA Automobile → pick QA_Party_Debtor → save → Columns present; statuses Paid and Partial shown correctly', { tag: ['@TC_CSAL_141', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_141', verifiedOn: '2026-11-19', createsData: true });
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
  // Search QA_Party_Debtor
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Party Name');
  // Party QA_Party_Debtor
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Product cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty cell ready
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 3
  await app.fill('#txt-quantity-0', '3', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Save
  await app.press('F10');
  // Mode Of Payment opens
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Cash received 150
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '150', { insideModal: true });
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
  // New Sale Bill (Alt+N)
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Party_Debtor
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Party Name');
  // Party QA_Party_Debtor
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Product cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty cell ready
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 4
  await app.fill('#txt-quantity-0', '4', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Save
  await app.press('F10');
  // Mode Of Payment opens
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Cash received 80
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '80', { insideModal: true });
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
  // Column Bill No.
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="entryNo"][contains(.,"Bill No")]');
  // Column Date
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="billDate"][contains(.,"Date")]');
  // Column Party
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="tmp_LedgerName"][contains(.,"Party")]');
  // Column (payment) Status
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="Status"][contains(.,"Status")]');
  // Column Amount
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="totaliteminvoice"][contains(.,"Amount")]');
  // Fully paid bill (150 of 150): Paid
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"150.00")]]//div[@col-id="Status" and normalize-space(.)="Paid"]');
  // Part paid bill (80 of 200): Partial
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"200.00")]]//div[@col-id="Status" and normalize-space(.)="Partial"]');
  // Date shown
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"200.00")]]//div[@col-id="billDate" and normalize-space(.)="{today}"]');
  await app.screenshot('TC_CSAL_141_list');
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
    // Focus the test bill 150.00
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"150.00")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Focused row is the test bill
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="totaliteminvoice" and contains(.,"150.00")]]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"150.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Bill No.');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test bill deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"150.00")]]');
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
    // Focus the test bill 200.00
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"200.00")]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Focused row is the test bill
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="totaliteminvoice" and contains(.,"200.00")]]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"200.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.waitText('Do you want to delete this Bill No.');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    // Test bill deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="totaliteminvoice" and contains(.,"200.00")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
