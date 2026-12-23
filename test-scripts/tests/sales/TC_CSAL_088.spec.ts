// TC_CSAL_088: Convert action on a converted or cancelled order shows 'Order converted in Bill/Challan'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, sale-order, conversion, negative, passed
// Preconditions:
//   - Data: a fully converted QA_ order and a cancelled QA_ order
//   - Manual steps: Sale > Order list -> action menu -> Convert
//   - KB: sales-purchase/10 2.2 F5c (AlertMsg.orderUsed)
//   - Data: makes its own orders for QA_Party_Debtor (one converted into a saved bill, one closed); no pending order is left behind
// Expected:
//   - Message 'Order converted in Bill/Challan'; no bill is opened
// Destructive: yes
// spec-hash: a925431cfa758682
import { test, expect } from '../../lib/fixtures';

test('Convert action on a converted or cancelled order shows \'Order converted in Bill… → in QA Pharma Distribution → save → Message \'Order converted in Bill/Challan\'; no bill is opened', { tag: ['@TC_CSAL_088', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_088', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Order + (new order)
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")][1]');
  await app.waitText('Order No.');
  await app.sleep(3);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Order number
  await app.readValue('[formcontrolname="entryNo"]', 'on1');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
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
  await app.sleep(2.5);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1.5);
  // Leave the grid cell
  await app.press('Escape');
  await app.sleep(1);
  // Save the order
  await app.press('F10');
  // Saved: print window
  await app.waitText('Format');
  // Close print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Next order opened: close its party list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next (empty) order
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Order list
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.waitText('Sale Order List');
  await app.sleep(4);
  // Order 1 is Pending
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on1}"]][contains(.,"Pending")]');
  // Focus the order row (the row menu acts on the focused row)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on1}"]]//div[@col-id="entryNo"]');
  await app.sleep(1);
  // Focused row is our order
  await app.assertVisible('xpath=//div[@role="row"][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[@col-id="entryNo" and normalize-space()="{ctx.on1}"]]');
  // Row menu
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on1}"]]//div[@col-id="1"]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Convert To Bill
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Convert To Bill"]');
  // Sale bill opens with the order loaded
  await app.waitText('Bill No.');
  await app.sleep(4);
  // Order item loaded
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Mode Of Payment: SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print window
  await app.waitText('Format');
  // Close print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Next bill opened: close its party list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next (empty) bill, if one opened
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Order list
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.waitText('Sale Order List');
  await app.sleep(4);
  // Order 1 is Converted
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on1}"]][contains(.,"Converted")]');
  // Focus the order row (the row menu acts on the focused row)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on1}"]]//div[@col-id="entryNo"]');
  await app.sleep(1);
  // Focused row is our order
  await app.assertVisible('xpath=//div[@role="row"][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[@col-id="entryNo" and normalize-space()="{ctx.on1}"]]');
  // Row menu
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on1}"]]//div[@col-id="1"]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Convert To Bill
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Convert To Bill"]');
  // Message; no bill is opened
  await app.waitText('Order Converted In Bill/Challan');
  await app.screenshot('TC_CSAL_088_converted');
  await app.sleep(3);
  // Still on the Sale Order List
  await app.assertVisible('xpath=//*[normalize-space()="Sale Order List"]');
  // No bill form opened
  await app.assertNotVisible('xpath=//input[starts-with(@id,"txtbillDate")]');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Order + (new order)
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")][1]');
  await app.waitText('Order No.');
  await app.sleep(3);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Order number
  await app.readValue('[formcontrolname="entryNo"]', 'on2');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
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
  await app.sleep(2.5);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Leave the grid cell
  await app.press('Escape');
  await app.sleep(1);
  // Save the order
  await app.press('F10');
  // Saved: print window
  await app.waitText('Format');
  // Close print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Next order opened: close its party list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next (empty) order
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Order list
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.waitText('Sale Order List');
  await app.sleep(4);
  // Focus the order row (the row menu acts on the focused row)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on2}"]]//div[@col-id="entryNo"]');
  await app.sleep(1);
  // Focused row is our order
  await app.assertVisible('xpath=//div[@role="row"][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[@col-id="entryNo" and normalize-space()="{ctx.on2}"]]');
  // Row menu
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on2}"]]//div[@col-id="1"]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Close Order
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Close Order"]');
  await app.waitText('Do you want to close the Order');
  // Yes: close the order
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  // Order 2 shows ---Closed---
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on2}"]][contains(.,"Closed")]');
  // Focus the order row (the row menu acts on the focused row)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on2}"]]//div[@col-id="entryNo"]');
  await app.sleep(1);
  // Focused row is our order
  await app.assertVisible('xpath=//div[@role="row"][contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[@col-id="entryNo" and normalize-space()="{ctx.on2}"]]');
  // Row menu
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.on2}"]]//div[@col-id="1"]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Convert To Bill
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Convert To Bill"]');
  // Same message for the closed order; no bill is opened
  await app.waitText('Order Converted In Bill/Challan');
  await app.screenshot('TC_CSAL_088_closed');
  await app.sleep(3);
  // No bill form opened
  await app.assertNotVisible('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
