// TC_SALE_118: Check net Scheme after (enabling /disabling) if it is working properly or not
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-060 (Sale checklist row 60)
//   - Group: Discount and scheme
//   - Needs: any trade
// Destructive: yes
// spec-hash: 111eaa25dc346768
import { test, expect } from '../../lib/fixtures';

test('Check net Scheme after (enabling /disabling) if it is working properly or not → in QA Billing General → set Net Scheme = Yes → pick QA_Item_GST12 → set Net Scheme = No', { tag: ['@TC_SALE_118', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_118', createsData: false });
  await app.useCompany('QA Billing General');
  // Net Scheme on
  await app.setSetting('Net Scheme = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'Yes');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Decimal = Always
  await app.select('#freeQuantityRequiredinDecimal', 'Always');
  await app.sleep(2);
  await app.assertValue('#freeQuantityRequiredinDecimal', 'Always');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Product cell of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('3', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  // Qty 3
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free column asked after Qty
  await app.assertVisible('#txt-free-0:focus');
  // Free 1.5
  await app.fill('#txt-free-0', '1.5');
  await app.press('Enter');
  await app.sleep(2);
  // Net Scheme = Yes: app offers to value the fraction
  await app.waitText('Net Scheme Allowed');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"1.50")]');
  // Net Scheme Yes: 0.5 fraction valued (50.00): 300 - 50 = 250.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"250.00")]');
  await app.screenshot('TC_SALE_118_yes');
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Net Scheme off
  await app.setSetting('Net Scheme = No');
  await app.press('Alt+H');
  await app.sleep(2);
  // Only if an unsaved bill was open
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Product cell of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('3', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  // Qty 3
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free column asked after Qty
  await app.assertVisible('#txt-free-0:focus');
  // Free 1.5
  await app.fill('#txt-free-0', '1.5');
  await app.press('Enter');
  await app.sleep(2);
  // Net Scheme = No: no fraction valuation offered
  await app.assertNoText('Net Scheme Allowed');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  // No value for the fraction
  await app.assertNotVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"250.00")]');
  await app.screenshot('TC_SALE_118_no');
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale back to No
  await app.select('#freeQtyConditionOnSale', 'No');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'No');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
});
