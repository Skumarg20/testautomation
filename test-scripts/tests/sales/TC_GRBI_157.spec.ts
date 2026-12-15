// TC_GRBI_157: Delete a multi unit sale bill restores stock in base units
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, multiunit, stock, delete, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: bill selling 24 pieces (2 boxes) of an item with stock 36
//   - Manual steps: Sale > Bill list -> Delete the bill -> confirm -> check item stock
//   - KB: 09 doc 2.7 (SaleChallanBillMultiUnit persistence); procedure usp_recalculatestockMultiUnit
//   - Open question: delete-side handling of multi-unit rows not read in code. Re-check 2026-11-17: only data fixes for multi unit errors on delete (jira:MBC-7052, jira:MBC-3173, Done); no expected stock rule.
// Expected:
//   - Stock returns to 60 pieces (5:0)
// Destructive: yes
// spec-hash: 0849cadabd761de5
import { test, expect } from '../../lib/fixtures';

test('Delete a multi unit sale bill restores stock in base units → in QA Grocery → pick QA_Item_GST12 → pick QA_C157 → save → Stock returns to 60 pieces (5:0)', { tag: ['@TC_GRBI_157', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_157', createsData: true });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Multi unit on in QA Grocery
  await app.assertSetting('Multi Unit Required In Sale = Yes');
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
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close a party / unsaved-bills popup if one opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Bill number
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // Product cell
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
  await app.sleep(2);
  // Take the first batch / M.R.P lot if that window opened
  await app.press('Enter', { optional: true, note: 'Take the first batch / M.R.P lot if that window opened' });
  await app.sleep(2);
  // Qty cell
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('2');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  // Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Customer Name (mandatory in QA Grocery)
  await app.fill('[formcontrolname="PatientName"]', 'QA_C157');
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10', { optional: true });
  await app.waitText('Mode Of Payment');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape');
  await app.sleep(1.5);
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
  // Stock down by 2 after the bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0-2}"]', { note: 'Stock down by 2 after the bill' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Focus the bill row
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="{ctx.bno}"]');
  await app.sleep(1.5);
  // Row menu
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Delete
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
  await app.sleep(2);
  await app.waitText('Do you want to delete this');
  // Confirmation names the bill
  await app.assertText('{ctx.bno}');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Bill removed from the list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]');
  // No multi-unit error on delete
  await app.assertNoText('multi unit');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock back to the value before the bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0}"]', { note: 'Stock back to the value before the bill' });
  await app.screenshot('TC_GRBI_157');
});
