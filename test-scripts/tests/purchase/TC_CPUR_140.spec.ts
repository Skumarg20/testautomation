// TC_CPUR_140: Manual purchase return challan saves with 'Purchase Return Challan Saved successfully' and reduces stock
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, return, challan, stock, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Purchase Return Challan = Yes
//   - Data: item stock 10
//   - Manual steps: Purchase > Return Challan -> Create -> party -> Manual -> Ok -> Enter -> item -> qty 2 -> Save
//   - KB: careportal:301203#3, jira:MBC-3004 (manual return challan must save)
// Expected:
//   - Message 'Purchase Return Challan Saved successfully'; stock falls by 2; supplier ledger unchanged
// Destructive: yes
// spec-hash: dc38c8ba7d9172e1
import { test, expect } from '../../lib/fixtures';

test('Manual purchase return challan saves with \'Purchase Return Challan Saved succes… → in QA GST Billing General → Message \'Purchase Return Challan Saved successfully\'; stock falls by…', { tag: ['@TC_CPUR_140', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_140', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Purchase Return Challan = Yes'] });
  // Precondition: Purchase Return Challan = Yes
  await app.ensureSetting('Purchase Return Challan = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.setSetting('Purchase Return Challan = Yes');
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
  // Purchase > Return Challan (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return Challan"]');
  await app.waitText('Purchase Return Challan List');
  await app.sleep(3);
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Bill Details');
  await app.select('#returnOfBill', 'Manual');
  await app.sleep(1);
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  await app.clickText('Save', { optional: true, insideModal: true });
  await app.waitText('Purchase Return Challan Saved successfully');
  await app.screenshot('TC_CPUR_140_msg');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('xpath=//button[contains(normalize-space(),"Close") and contains(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  // Stock falls by 2
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s-2}"]', { note: 'Stock falls by 2' });
});
