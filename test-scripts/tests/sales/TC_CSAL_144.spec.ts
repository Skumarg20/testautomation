// TC_CSAL_144: Delete a bill - stock, party ledger and outstanding are reversed
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, delete, stock, ledger, passed
// Preconditions:
//   - Data: unadjusted QA_ bill QA_Item1 qty 2, value 224
//   - Manual steps: Sale > Bill -> three dots -> Delete -> Yes
//   - KB: careportal:309046; procedure usp_mob_deletesalebill (bill, AccountingDetails, Outstanding marked deleted, stock restored)
//   - Data: the steps make their own bill (QA_Item_GST12 x2 = 240.00, Cash Account, customer QA_C144) and delete it
//   - QA Grocery has Multi Unit on (since 2026-11-19): the Qty cell is #txt-unitToEnteredValue-0
// Expected:
//   - Bill removed from the list; QA_Item_GST12 stock back up by 2 (to its value before the bill)
// Destructive: yes
// spec-hash: 26bbc84495d90cc5
import { test, expect } from '../../lib/fixtures';

test('Delete a bill - stock, party ledger and outstanding are reversed → in QA Grocery → pick QA_Item_GST12 → pick QA_C144 → save → Bill removed from the list; QA_Item_GST12 stock back up by 2 (to its…', { tag: ['@TC_CSAL_144', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_144', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's0', { note: 'Stock of QA_Item_GST12' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Bill number of this bill
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Typing opens Select Item
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the M.R.P 120 lot
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell (Unit-1, multi unit is on in QA Grocery)
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('2');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Customer Name (mandatory in QA Grocery)
  await app.fill('[formcontrolname="PatientName"]', 'QA_C144');
  // Bill value 2 x 120
  await app.assertText('240.00');
  // Save
  await app.press('F10');
  await app.sleep(1.5);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
  // Save payment (Cash)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Print popup after save
  await app.waitText('Select Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Esc Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock went down by 2 after the bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0-2}"]', { note: 'Stock went down by 2 after the bill' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Focus the saved bill row
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="{ctx.bno}"]');
  await app.sleep(1.5);
  // Row = our bill (QA_C144, 240.00)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"QA_C144")][contains(.,"240.00")]');
  // Three-dot menu of that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Delete
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
  await app.sleep(2);
  await app.waitText('Do you want to delete this');
  // Confirmation names our bill number
  await app.assertText('{ctx.bno}');
  await app.screenshot('TC_CSAL_144_confirm');
  // Yes, delete
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Bill removed from the list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]');
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock back to the value before the bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0}"]', { note: 'Stock back to the value before the bill' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.screenshot('TC_CSAL_144_stock');
});
