// TC_CSAL_091: Pending order still offered in Sale Bill when Challan is also enabled and the party has no pending challan
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, sale-order, regression, passed
// Preconditions:
//   - Settings: Sale Order = Yes, Sale Challan = Yes
//   - Data: QA_Party1 with a pending order and no pending challan
//   - Manual steps: Sale > Bill -> QA_Party1
//   - KB: support:cluster:sale:sale_order:1 (pending order not shown when challan enabled)
//   - Settings: Sale Order = Yes; Sale Challan = Yes (set by the steps, restored to No)
//   - Data: QA_Party_Debtor with no pending challan; the steps create the pending order
// Expected:
//   - Pending order picker opens for QA_Party1
// Destructive: yes
// spec-hash: b2811492e24b5a7b
import { test, expect } from '../../lib/fixtures';

test('Pending order still offered in Sale Bill when Challan is also enabled and the p… → in QA Mobile Trade → set Sale Challan = Yes → set Sale Order = Yes → Pending order picker opens for QA_Party1', { tag: ['@TC_CSAL_091', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_091', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Sale Order = Yes', 'Sale Challan = Yes'] });
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes', { optionalEnv: true });
  // Precondition: Sale Challan = Yes
  await app.ensureSetting('Sale Challan = Yes', { optionalEnv: true });
  // Precondition: Sale Challan = Yes (this company has No)
  await app.setSetting('Sale Challan = Yes');
  await app.ensureSetting('Sale Challan = Yes');
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes');
  // Start on the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Side menu icon: Purchase (side menu groups remember open/closed)
  await app.click('xpath=//a[.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  // Side menu icon: Sale
  await app.click('xpath=//a[.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1);
  // Sale > Order (+): new Sale Order
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.waitText('Order No.');
  await app.sleep(3);
  // Close the Select Party window that opens by itself
  await app.press('Escape', { note: 'Close the Select Party window that opens by itself' });
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Spacebar in Party Name opens Select Party
  await app.press('Space', { note: 'Spacebar in Party Name opens Select Party' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Enter on the Product cell opens Select Item
  await app.press('Enter', { note: 'Enter on the Product cell opens Select Item' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  // Quantity 2
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free: leave 0 (the Free column shows only when Sales Promotions / Free Quantity is on)
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('5', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.5);
  // Order rate 50
  await app.assertValue('#txt-salePurchaseRate-0', '50');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1);
  // Order 2 x 50 = 100.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  // Remember the Order No.
  await app.readValue('xpath=//*[normalize-space(text())="Order No."]/following::input[1]', 'ord');
  // F10: cursor goes to Bill Discount first
  await app.press('F10');
  await app.sleep(1.5);
  // Save the order
  await app.press('F10');
  // Print window opens after save
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  // A new order opens with Select Party: close it
  await app.press('Escape', { note: 'A new order opens with Select Party: close it' });
  await app.sleep(1);
  // Close the empty new order
  await app.press('Escape');
  await app.sleep(1);
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  // Party has a pending order and no pending challan: the pending order picker opens
  await app.waitText('Pending Orders of QA_Party_Debtor');
  // The new order {ctx.ord} is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(.)="{ctx.ord}"]]');
  await app.screenshot('TC_CSAL_091');
  // Close the picker without taking the order
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close on the bill
  await app.clickText('Close');
  await app.sleep(1);
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Back to the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Side menu icon: Purchase (side menu groups remember open/closed)
  await app.click('xpath=//a[.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  // Side menu icon: Sale
  await app.click('xpath=//a[.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1);
  // Sale > Order: Sale Order List
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.waitText('Sale Order List');
  await app.sleep(3);
  // Clean-up: three dots on order {ctx.ord}
  await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]//div[@col-id="1"]//button[@data-toggle="dropdown"]');
  await app.sleep(1);
  // Close Order (so later sale bills of this party do not offer it as pending)
  await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]//div[@col-id="1"]//a[contains(normalize-space(.),"Close Order")]');
  await app.waitText('Do you want to close the Order');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Order {ctx.ord} shows ---Closed---
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]][.//div[contains(.,"Closed")]]');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Put Sale Challan back to No
  await app.setSetting('Sale Challan = No');
  await app.assertSetting('Sale Challan = No');
});
