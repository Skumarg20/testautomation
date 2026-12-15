// TC_CPUR_103: 'Order Pending/Delete after convert' = Delete removes the order once converted
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, conversion, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Order Pending/Delete after convert into Bill/Challan - Purchase = Delete (setting 209: 1 Pending, 2 Delete)
//   - Data: pending purchase order
//   - Manual steps: convert it fully into a bill -> open Purchase Order list
//   - Open question: re-checked KB - careportal:296929 covers converting a pending order into a bill, not setting 209; whether a partly converted order is also deleted is not documented.
//   - KB: registry setting 209, codekb md sales-purchase/10 F11 (isdelete 3 = deleted by CR 209); careportal:296929#0 (re-checked)
// Expected:
//   - Converted order no longer appears in the Purchase Order list; with Pending it stays listed as Converted
// Destructive: yes
// spec-hash: 4c7362cebaf1bc38
import { test, expect } from '../../lib/fixtures';

test('\'Order Pending/Delete after convert\' = Delete removes the order once converted → in QA GST Billing General → Converted order no longer appears in the Purchase Order list; with Pe…', { tag: ['@TC_CPUR_103', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_103', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Order Pending/Delete after convert into Bill/Challan - Purchase = Delete'] });
  // Precondition: Order Pending/Delete after convert into Bill/Challan - Purchase = Delete
  await app.ensureSetting('Order Pending/Delete after convert into Bill/Challan - Purchase = Delete', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // CR 209 = Delete (runner restores)
  await app.setSetting('Order Pending/Delete after convert into Bill/Challan - Purchase = Delete');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Order
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order List');
  await app.sleep(3);
  // Create: new Purchase Order
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 5
  await app.fill('#txt-quantity-0', '5', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '5');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free 0
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10)
  await app.press('F10');
  // Order saved; a new order opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.fill('input[id^="txtentryNo"]', 'QA-PB{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.waitText('Pending Orders of QA_Supplier');
  await app.sleep(1.5);
  // Our order (5 x 100 + 12% GST)
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][.//div[contains(.,"560.00")]])[last()]//div[@col-id="entryNo"]', { insideModal: true });
  await app.sleep(1);
  // Order number
  await app.readValue('xpath=(//ngb-modal-window//div[@role="row"][.//div[contains(.,"560.00")]])[last()]//div[@col-id="entryNo"]', 'ord');
  // Select the order
  await app.press('Space', { note: 'Select the order' });
  await app.sleep(1);
  await app.press('F10');
  await app.waitText('Pending Order Item');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(3);
  // Order item loaded into the bill
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Save
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  // Save
  await app.press('Enter');
  // Bill Adjustment popup (not always)
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  // Save the bill adjustment (only when it came)
  await app.press('F10', { ifText: 'Bill Adjustment' });
  // Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Bill Details window (when shown): Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Transport Detail")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Save again (not needed once a new bill opened)
  await app.press('F10', { unlessText: 'Select Party' });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  await app.closeForm({ optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Order
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order List');
  await app.sleep(3);
  // With Delete: converted order no longer listed
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]');
  await app.screenshot('TC_CPUR_103');
  await app.cleanup(async () => {
    // Esc: close any open window
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new blank form
    await app.press('Escape');
    await app.sleep(1.5);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
