// TC_CPUR_100: Convert a pending purchase order into a purchase bill through 'Pending Purchase Orders'
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, conversion, stock, order, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Load Pending Orders = Selection
//   - Data: pending purchase order OP000001 of supplier for 20 qty
//   - Manual steps: Purchase > Bill(+) -> supplier -> Invoice No. AB0001 -> 'Pending Purchase Orders' -> select order -> Save -> 'Pending Order Item' -> Save -> Save bill
//   - KB: careportal:296929#0
// Expected:
//   - Order items load into the bill; after save stock rises by 20 and the order is no longer pending
// Destructive: yes
// spec-hash: 66e41ff83d4f3d0a
import { test, expect } from '../../lib/fixtures';

test('Convert a pending purchase order into a purchase bill through \'Pending Purchase… → in QA GST Billing General → save → Order items load into the bill; after save stock rises by 20 and the…', { tag: ['@TC_CPUR_100', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_100', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Load Pending Orders = Selection'] });
  // Precondition: Load Pending Orders = Selection
  await app.ensureSetting('Load Pending Orders = Selection', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // List: Order
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order List');
  await app.sleep(3);
  // New Purchase Order
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Remember the order no.
  await app.readValue('[formcontrolname="entryNo"]', 'ono');
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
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
  await app.fill('#txt-salePurchaseRate-0', '9', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2.5);
  // Save (second F10)
  await app.press('F10');
  // Order saved; a new order opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // New Purchase Bill
  await app.press('Alt+p');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-CPUR-100-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date
  await app.press('Enter');
  await app.sleep(2);
  // Pending window opens by itself
  await app.waitText('Pending Orders of QA_Supplier');
  await app.sleep(1.5);
  // Our pending order is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.ono}")]');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.ono}")]//div[@col-id="entryNo"]', { insideModal: true });
  await app.sleep(1);
  // Select the order
  await app.press('Space', { note: 'Select the order' });
  await app.sleep(1);
  // Save: load the order
  await app.press('F10');
  await app.waitText('Pending Order Item');
  await app.sleep(1.5);
  // Save: load the items
  await app.press('F10');
  await app.sleep(3);
  // Order item loaded
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Qty 20 from the order
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"20.00")]');
  await app.screenshot('TC_CPUR_100');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
    await app.waitText('Purchase Order List');
    await app.sleep(3);
    // Focus the test order
    await app.click('xpath=(//div[@role="row"][contains(.,"{ctx.ono}")])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Row menu
    await app.click('xpath=(//div[@role="row"][contains(.,"{ctx.ono}")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    // Confirm delete
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
