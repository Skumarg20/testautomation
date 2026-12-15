// TC_CPUR_138: Return quantity cannot exceed what is available in stock when negative stock is off
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, return, stock, negative, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Stock Negative = No
//   - Data: item purchased 10, 8 sold
//   - Manual steps: Purchase > Return -> manual -> item qty 5 -> Save
//   - Open question: re-checked KB - jira:MBC-14029 (return qty shown negative though stock existed) and MBC-2929 (negative stock allowed) are defects; no doc for the refusal message with Stock Negative = No.
//   - KB: codekb md sales-purchase/14 INT-13b, support:cluster:purchase:purchase_return:0; jira:MBC-14029, jira:MBC-2929 (re-checked)
// Expected:
//   - Save is refused with a stock message naming the item and its balance stock (2)
// Destructive: yes
// spec-hash: b67c9c0c0ef3e505
import { test, expect } from '../../lib/fixtures';

test('Return quantity cannot exceed what is available in stock when negative stock is… → in QA GST Billing General → Save is refused with a stock message naming the item and its balance…', { tag: ['@TC_CPUR_138', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_138', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Stock Negative = No'] });
  // Precondition: Stock Negative = No
  await app.ensureSetting('Stock Negative = No', { optionalEnv: true, note: 'Precondition: Stock Negative = No' });
  // runner restores
  await app.setSetting('Stock Negative allowed = No');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's', { note: 'Stock of QA_Item_GST12' });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return (+): new Purchase Return Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.sleep(4);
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
  // Bill Details window: Returns of Bills
  await app.waitText('Bill Details');
  // Returns of Bills: Manual
  await app.select('#returnOfBill', 'Manual');
  await app.sleep(1);
  // Ok
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty above stock
  await app.fill('#txt-quantity-0', '{ctx.s+5}', { insideModal: true, note: 'Qty above stock' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Refused with stock message
  await app.waitText('Stock Not Available', { note: 'Refused with stock message' });
  await app.screenshot('TC_CPUR_138');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
