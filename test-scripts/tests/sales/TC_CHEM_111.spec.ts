// TC_CHEM_111: Chemist Default Billing Rate = M.R.P.: sale row rate is the batch MRP
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, rates, mrp, calculation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Sale Bill > Default Billing Rate = M.R.P. (crawl: Chemist 'M.R.P.', Pharma 'A-Rate')
//   - Data: batch QA_B_A MRP 100, rate A 85
//   - Manual steps: Sale > Bill -> Cash -> QA_BATCH_ITEM batch QA_B_A qty 2
//   - KB: ContRoomSettingSaleBill form field DefaultBillingRate; registry:setting:292 option list (3 = M.R.P., 5 = A-Rate)
// Expected:
//   - Rate = 100 (MRP); line amount 200 (inclusive, Calculation Type in Sale = Inclusive)
// Destructive: yes
// spec-hash: eaa17d672b6438df
import { test, expect } from '../../lib/fixtures';

test('Chemist Default Billing Rate = M.R.P.: sale row rate is the batch MRP → in QA Chemist → pick QA_Item_GST12 → Rate = 100 (MRP); line amount 200 (inclusive, Calculation Type in Sal…', { tag: ['@TC_CHEM_111', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_111', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Default Billing Rate = M.R.P'] });
  // Precondition: Default Billing Rate = M.R.P
  await app.ensureSetting('Default Billing Rate = M.R.P', { optionalEnv: true });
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
  // Rates Pick = Batchwise
  await app.select('#rateFromMasterBatchDate', 'Batchwise', { note: 'Rates Pick = Batchwise' });
  await app.sleep(3);
  await app.assertValue('#rateFromMasterBatchDate >> visible=true', 'Batchwise');
  // Default Billing Rate = M.R.P.
  await app.select('#DefaultBillingRate', 'M.R.P.');
  await app.sleep(3);
  await app.assertValue('#DefaultBillingRate >> visible=true', 'M.R.P.');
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
  // Quantity 2
  await app.press('2', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '2');
  await app.press('Enter');
  await app.sleep(2);
  // Click outside the grid
  await app.click('xpath=(//*[normalize-space()="Discount Info"])[1]');
  await app.sleep(2);
  // Rate = batch QAB1 M.R.P. 120.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"120.00")])[1]', { note: 'Rate = batch QAB1 M.R.P. 120.00' });
  // Amount 2 x 120 = 240.00 (tax inclusive)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"240.00")])[1]');
  await app.screenshot('TC_CHEM_111');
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
});
