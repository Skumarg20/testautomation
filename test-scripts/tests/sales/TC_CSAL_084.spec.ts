// TC_CSAL_084: Create a Sale Order - party by Spacebar, item, quantity, Save
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, sale-order, positive, passed
// Preconditions:
//   - Settings: Sale Order = Yes
//   - Manual steps: Sale > Order (+) -> date -> Spacebar in Party Name -> QA_Party1 -> Enter -> Select Item -> qty 5 -> Save
//   - KB: careportal:296573
//   - Data: QA_Party_Debtor (stands for QA_Party1), QA_Item_GST5
// Expected:
//   - Order is saved and listed in Sale > Order list with status Pending
// Destructive: yes
// spec-hash: c89e8f62a7eb4cba
import { test, expect } from '../../lib/fixtures';

test('Create a Sale Order - party by Spacebar, item, quantity, Save → in QA Mobile Trade → set Sale Order = Yes → go to /dashboard → save → Order is saved and listed in Sale > Order list with status Pending', { tag: ['@TC_CSAL_084', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_084', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Sale Order = Yes'] });
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes', { optionalEnv: true });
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
  await app.press('5', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  // Quantity 5
  await app.assertValue('#txt-quantity-0', '5');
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
  // Line amount 5 x 47 = 235.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"235.00")]');
  // Invoice Value 235.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"235.00")]');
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
  // The new order {ctx.ord} is in today's Sale Order List
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]');
  // Party QA_Party_Debtor
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]][.//div[@col-id="tmp_LedgerName" and contains(.,"QA_Party_Debtor")]]');
  // Status Pending
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]][.//div[@col-id="Status" and normalize-space(.)="Pending"]]');
  // Amount 235.00
  await app.assertVisible('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]][.//div[@col-id="totaliteminvoice" and contains(.,"235.00")]]');
  await app.screenshot('TC_CSAL_084');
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
});
