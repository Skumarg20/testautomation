// TC_CSAL_098: Sale Challan with pending order picks order lines into the challan
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, challan, sale-order, conversion, passed
// Preconditions:
//   - Data: QA_Party1 with pending order
//   - Manual steps: Sale > Challan -> QA_Party1 -> pending order -> item picker -> Save
//   - KB: system-kb/journeys.md steps 2-3; sales-purchase/10 F2
//   - Settings: Sale Order = Yes; Sale Challan = Yes (set by the steps, restored to No)
//   - Data: QA_Party_Debtor (stands for QA_Party1), QA_Item_GST18 with stock; the steps create the order, save a challan and convert it into a bill
// Expected:
//   - Order quantities reduce by the challan quantities; order status Partial/Converted; challan saved
// Destructive: yes
// spec-hash: d40637c337c0bec4
import { test, expect } from '../../lib/fixtures';

test('Sale Challan with pending order picks order lines into the challan → in QA Mobile Trade → set Sale Challan = Yes → Order quantities reduce by the challan quantities; order status Parti…', { tag: ['@TC_CSAL_098', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_098', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Sale Order = Yes'] });
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes', { optionalEnv: true });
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
  await app.waitText('QA_Item_GST18');
  // Pick QA_Item_GST18
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST18"]', { insideModal: true, note: 'Pick QA_Item_GST18' });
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
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1);
  // Order: QA_Item_GST18 2 x 200 = 400.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"400.00")]');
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
  // Alt+C: new Sale Challan
  await app.press('Alt+c');
  await app.waitText('Challan No.');
  // Select Party opens by itself
  await app.waitText('Select Party', { note: 'Select Party opens by itself' });
  await app.waitText('QA_Party_Debtor');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  // Pending orders of the party are offered
  await app.waitText('Pending Orders of QA_Party_Debtor');
  // Tick order {ctx.ord}
  await app.click('xpath=//ngb-modal-window//div[@role="row" and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]//div[@col-id="0"]', { insideModal: true });
  // Save (F10) in Pending Orders
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  // Item picker of the selected order
  await app.waitText('Pending Order Item');
  // Order line QA_Item_GST18 2 + 0
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(.)="QA_Item_GST18"]]//div[@col-id="qtywithfree" and contains(.,"2 + 0")]');
  // Save in Pending Order Item
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.sleep(4);
  // Challan line QA_Item_GST18 from the order
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST18")]');
  // Quantity 2 from the order
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // Amount 400.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"400.00")]');
  // Remember the Challan No.
  await app.readValue('xpath=//*[normalize-space(text())="Challan No."]/following::input[1]', 'ch');
  // Leave the grid
  await app.clickText('Challan No.');
  // F10: cursor goes to Bill Discount first
  await app.press('F10');
  await app.sleep(1.5);
  // Save the challan
  await app.press('F10');
  // Print window after save
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  // New challan opens with Select Party: close it
  await app.press('Escape', { note: 'New challan opens with Select Party: close it' });
  await app.sleep(1);
  // Close the empty new order
  await app.press('Escape');
  await app.sleep(1);
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Order {ctx.ord} is Converted (2 ordered, 2 taken into the challan)
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]][.//div[@col-id="Status" and normalize-space(.)="Converted"]]');
  await app.screenshot('TC_CSAL_098');
  // Clean-up: convert the challan into a bill so the party has no pending challan
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Side menu icon: Purchase (side menu groups remember open/closed)
  await app.click('xpath=//a[.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  // Side menu icon: Sale
  await app.click('xpath=//a[.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1);
  // Sale > Challan list
  await app.click('xpath=//a[@title="Challan" and starts-with(@id,"menu-2-")]');
  await app.waitText('Sale Challan List');
  await app.sleep(3);
  // Challan {ctx.ch} is listed (saved)
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ch}"]]');
  // Three dots on challan {ctx.ch}
  await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ch}"]]//div[@col-id="1"]//button[@data-toggle="dropdown"]');
  await app.sleep(1);
  // Convert To Bill
  await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ch}"]]//div[@col-id="1"]//a[contains(normalize-space(.),"Convert To Bill")]');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill line qty 2 from the challan
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(1.5);
  // Save the bill
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(3);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Put Sale Challan back to No
  await app.setSetting('Sale Challan = No');
  await app.assertSetting('Sale Challan = No');
});
