// TC_CSAL_024: Chemist company does not offer free quantity in the sale bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Free Quantity Required in Sale = Yes in a Chemist company
//   - KB: careportal:296580 ('Free Qty does not work in the Chemist trade'); careportal:296580#0 re-checked
//   - Answered from KB: careportal:296580 states 'Free Qty does not work in the Chemist trade' (the article shows the 'Free Quantity Required in Sale' Yes/No switch for other trades), so the Free column is not expected in a Chemist sale bill even when the crawl shows the setting Yes.
// Expected:
//   - Free column is not available in the Chemist sale bill
// Destructive: yes
// spec-hash: 5b135bf26b7e802b
import { test, expect } from '../../lib/fixtures';

test('Chemist company does not offer free quantity in the sale bill → in QA Chemist → pick QA_Item_GST12 → in QA Billing General → Free column is not available in the Chemist sale bill', { tag: ['@TC_CSAL_024', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_024', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Free Quantity Required in Sale = Yes in a Chemist company'] });
  // Precondition: Free Quantity Required in Sale = Yes in a Chemist company
  await app.ensureSetting('Free Quantity Required in Sale = Yes in a Chemist company', { optionalEnv: true });
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Welcome To Marg Books');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Bill Date (also closes Set Transaction Preferences)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Bill Settings (gear icon)
  await app.click('#aControlRoomSetting');
  await app.sleep(3);
  // Advance Setting tab
  await app.click('xpath=(//tabs//ul/li)[last()]');
  await app.sleep(2);
  // Free Quantity Required in Sale = Yes (if offered)
  await app.select('#freeQtyConditionOnSale', 'Yes', { optional: true });
  await app.sleep(3);
  await app.assertValue('#freeQtyConditionOnSale >> visible=true', 'Yes', { optional: true });
  // Close the settings panel
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Welcome To Marg Books');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Bill Date (also closes Set Transaction Preferences)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Barcode cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="tmp_barcode"])[1]');
  // Enter on the empty Barcode cell opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell opens Select Item' });
  await app.waitText('Select Item');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Select QA_Item_GST12
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@placeholder="Search here.."]', note: 'Select QA_Item_GST12' });
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QAB1', { insideModal: true });
  await app.sleep(2);
  // Batch QAB1
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QAB1"]', { insideModal: true, note: 'Batch QAB1' });
  await app.sleep(1);
  // Select batch QAB1
  await app.press('Enter', { note: 'Select batch QAB1' });
  await app.sleep(2);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB1")])[1]');
  // Quantity 1
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(2);
  // QA Chemist: no Free column
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Free"]');
  // No Free qty box on the row
  await app.assertNotVisible('#txt-free-0');
  await app.screenshot('TC_CSAL_024_chemist');
  // Clear the unfinished line
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.press('Escape');
  await app.sleep(2);
  await app.waitText('without saving', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'Yes');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Product cell of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  // Qty 1
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // QA Billing General: Free cell asked after Qty
  await app.assertVisible('#txt-free-0:focus');
  // Free column shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Free"]');
  await app.screenshot('TC_CSAL_024_billing');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale back to No
  await app.select('#freeQtyConditionOnSale', 'No');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
});
