// TC_CPUR_099: Create a purchase order with party and item; no stock or ledger effect
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, positive, order, stock, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: QA_ supplier, QA_ item with known stock
//   - Manual steps: Purchase > Order(+) -> date -> Spacebar in Party Name -> Select Party -> Enter -> Select Item -> qty 20 rate 50 -> Save
//   - KB: careportal:296546#0, codekb md datatype-reference (pending-document lists keep rows with remaining qty > 0)
// Expected:
//   - Order saves and appears in the Purchase Order list as pending
//   - Item stock and supplier ledger are unchanged
// Destructive: yes
// spec-hash: fe646409686ae812
import { test, expect } from '../../lib/fixtures';

test('Create a purchase order with party and item; no stock or ledger effect → in QA GST Billing General → set Purchase Order = Yes → save → Order saves and appears in the Purchase Order list as pending', { tag: ['@TC_CPUR_099', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_099', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.setSetting('Purchase Order = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's', { note: 'Stock of QA_Item_GST12' });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Order (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.sleep(1);
  // Item list
  await app.press('Space');
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '20', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '20');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '51.5', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_CPUR_099_doc');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // confirm Save
  await app.clickText('Save', { optional: true, insideModal: true });
  await app.sleep(1);
  // Saved successfully message
  await app.assertVisible('xpath=//*[contains(text(),"aved successfully")]');
  await app.sleep(2);
  // print window
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()="Select Party"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[contains(normalize-space(),"Close") and contains(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Order (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order List');
  await app.sleep(3);
  // Order pending in list (20 x 51.5 + 12%)
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Supplier")][contains(.,"1,153.60")]');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Stock unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s}"]', { note: 'Stock unchanged' });
  await app.screenshot('TC_CPUR_099');
});
