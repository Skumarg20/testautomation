// TC_COTH_186: Daily flow 15: sale order converted to a bill reduces stock only once, at the bill
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, e2e, passed
// Preconditions:
//   - Settings: Sale Order = Yes (crawl value)
//   - Manual steps: Sale > Order 3 qty -> check stock -> list three dots -> Convert To Bill -> Save -> check stock and order list
//   - KB: careportal:308718
//   - Settings: Sale Order = Yes; Pick Rate/Discount from Sale Order (CR 4353) = No (default, not changed)
//   - Data: QA_Party_Debtor, QA_Item_GST5 with stock
// Expected:
//   - Order does not change stock; after the bill stock drops by 3 once; the order shows as converted/closed
// Destructive: yes
// spec-hash: 2b99a481daccf16d
import { test, expect } from '../../lib/fixtures';

test('Daily flow 15: sale order converted to a bill reduces stock only once, at the b… → in QA Mobile Trade → set Sale Order = Yes → Order does not change stock; after the bill stock drops by 3 once; th…', { tag: ['@TC_COTH_186', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_186', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Sale Order = Yes', 'Pick Rate/Discount from Sale Order = No'] });
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes', { optionalEnv: true });
  // Precondition: Pick Rate/Discount from Sale Order = No
  await app.ensureSetting('Pick Rate/Discount from Sale Order = No', { optionalEnv: true, note: 'Precondition: Pick Rate/Discount from Sale Order = No' });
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
  // Remember QA_Item_GST5 stock before the order
  await app.readValue('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_GST5"]]//div[@col-id="Opening"]', 'stock0', { note: 'Remember QA_Item_GST5 stock before the order' });
  // Pick QA_Item_GST5
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.press('3', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  // Quantity 3
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free: leave 0 (the Free column shows only when Sales Promotions / Free Quantity is on)
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('4', { target: '#txt-salePurchaseRate-0' });
  await app.press('7', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.5);
  // Order rate 47
  await app.assertValue('#txt-salePurchaseRate-0', '47');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1);
  // Order line 3 x 47 = 141.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"141.00")]');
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
  // Open Select Item in the next new order to look at stock
  await app.press('Enter', { note: 'Open Select Item in the next new order to look at stock' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  await app.sleep(1);
  // Saving the order did not change the stock
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(translate(.," ",""))="{ctx.stock0}"]', { note: 'Saving the order did not change the stock' });
  // Close Select Item
  await app.press('Escape', { note: 'Close Select Item' });
  await app.sleep(1);
  // Close the unsaved new order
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
  // Order {ctx.ord} is Pending
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]][.//div[@col-id="Status" and normalize-space(.)="Pending"]]');
  // Three dots on order {ctx.ord}
  await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]//div[@col-id="1"]//button[@data-toggle="dropdown"]');
  await app.sleep(1);
  // Convert To Bill
  await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]//div[@col-id="1"]//a[contains(normalize-space(.),"Convert To Bill")]');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Bill line QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Quantity 3 from the order
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"3.00")]');
  // Rate 50.00: item rate, not the order rate 47 (Pick Rate/Discount from Sale Order = No re-prices the line, KB INT-17b)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"50.00")]', { note: 'Rate 50.00: item rate, not the order rate 47 (Pick Rate/Discount from Sale Order = No re-prices the line, KB INT-17b)' });
  await app.screenshot('TC_COTH_186_bill');
  // F10: cursor goes to Bill Discount first
  await app.press('F10');
  await app.sleep(1.5);
  // Save the bill
  await app.press('F10');
  // Print window after save
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  await app.screenshot('TC_COTH_186_after');
  // After saving, the app returns to the Sale Order List
  await app.waitText('Sale Order List');
  // The list refreshes the order status a few seconds after the return (seen: assert ran before the status changed)
  await app.sleep(8);
  // Order {ctx.ord} now shows Converted
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]][.//div[@col-id="Status" and normalize-space(.)="Converted"]]');
  await app.screenshot('TC_COTH_186');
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
  // Open Select Item to look at stock after the bill
  await app.press('Enter', { note: 'Open Select Item to look at stock after the bill' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  await app.sleep(1);
  // Stock dropped by 3 once, at the bill
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(translate(.," ",""))="{ctx.stock0-3}"]', { note: 'Stock dropped by 3 once, at the bill' });
  await app.screenshot('TC_COTH_186_stock');
  // Close Select Item
  await app.press('Escape', { note: 'Close Select Item' });
  await app.sleep(1);
  // Close the unsaved new order
  await app.press('Escape');
  await app.sleep(1);
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
});
