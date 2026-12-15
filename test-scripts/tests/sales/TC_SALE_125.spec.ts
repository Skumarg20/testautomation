// TC_SALE_125: Check Lot Rate Calculations
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-090 (Sale checklist row 90)
//   - Group: Discount and scheme
//   - Needs: changes tenant settings, xdist group
// Destructive: yes
// spec-hash: 55dc37ce120b41ed
import { test, expect } from '../../lib/fixtures';

test('Check Lot Rate Calculations → in QA Billing General → set Lot Rate Calculation = F7 Key → pick QA_Item_GST12', { tag: ['@TC_SALE_125', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_125', createsData: false });
  await app.useCompany('QA Billing General');
  await app.ensureSetting('Lot Rate Calculation = F7 Key');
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
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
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
  await app.press('5', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  // Qty 5
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1);
  // Sale rate 100
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  // F7 on the rate opens Lot Rate
  await app.press('F7', { target: '#txt-salePurchaseRate-0' });
  await app.waitText('Lot Rate');
  await app.sleep(1);
  // Scheme Type Rate
  await app.select('#LOTRateinput', 'Rate');
  await app.press('Control+A', { target: '#LOTRateinput1' });
  await app.press('1', { target: '#LOTRateinput1' });
  await app.sleep(0.3);
  await app.press('0', { target: '#LOTRateinput1' });
  await app.sleep(0.3);
  // Lot 10
  await app.press('Enter', { target: '#LOTRateinput1' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#LOTRateinput2' });
  await app.press('1', { target: '#LOTRateinput2' });
  await app.sleep(0.3);
  // + 1 free
  await app.press('Enter', { target: '#LOTRateinput2' });
  await app.sleep(2);
  // Lot Rate window closed
  await app.assertNotVisible('#LOTRateinput1');
  // R 10+1: lot rate 100/11 x 10 = 90.91
  await app.assertValue('#txt-salePurchaseRate-0', '90.91');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // R 10+1, qty 5: 5 x 90.909 = 454.55 (scheme disc 45.45)
  await app.assertText('454.55');
  // Product cell of line 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-1', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-1' });
  await app.press('5', { target: '#txt-quantity-1' });
  await app.sleep(0.3);
  // Qty 5
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-1' });
  await app.sleep(1);
  // F7 on the rate opens Lot Rate
  await app.press('F7', { target: '#txt-salePurchaseRate-1' });
  await app.waitText('Lot Rate');
  await app.sleep(1);
  // Scheme Type Scheme
  await app.select('#LOTRateinput', 'Scheme');
  await app.press('Control+A', { target: '#LOTRateinput1' });
  await app.press('1', { target: '#LOTRateinput1' });
  await app.sleep(0.3);
  await app.press('0', { target: '#LOTRateinput1' });
  await app.sleep(0.3);
  // Lot 10
  await app.press('Enter', { target: '#LOTRateinput1' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#LOTRateinput2' });
  await app.press('1', { target: '#LOTRateinput2' });
  await app.sleep(0.3);
  // + 1 free
  await app.press('Enter', { target: '#LOTRateinput2' });
  await app.sleep(2);
  // Lot Rate window closed
  await app.assertNotVisible('#LOTRateinput1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // S 10+1, qty 5: row amount 500.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(.,"500.00")]');
  await app.screenshot('TC_SALE_125');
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
