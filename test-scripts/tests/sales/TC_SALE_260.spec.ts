// TC_SALE_260: Check * Key Net Rate Calculations
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-088 (Sale checklist row 88)
//   - Group: General
//   - Needs: any trade
//   - Control Room 'Ask Net Rate'
// Expected:
//   - With Ask Net Rate (Sale) = Ask on * Key, pressing * in the Rate cell of a new line opens a 'Net Rate' box showing the current rate
//   - The net rate typed there is taken back as the item rate and the amount is Qty x rate (tax 0% here; in a GST-registered company the rate is the net rate less tax)
// spec-hash: 3bebb0f1ccf1ecd2
import { test, expect } from '../../lib/fixtures';

test('Check * Key Net Rate Calculations → in QA Grocery → set Ask Net Rate #1 = Ask on * Key → pick QA_Item_GST12 → With Ask Net Rate (Sale) = Ask on * Key, pressing * in the Rate cell…', { tag: ['@TC_SALE_260', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_260', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery');
  // Sale: Ask Net Rate on * key (default)
  await app.ensureSetting('Ask Net Rate #1 = Ask on * Key');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('2', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 2
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  // Press * in the Rate cell
  await app.press('Shift+Digit8', { target: '#txt-salePurchaseRate-0' });
  // Net Rate box opens (shows 120.00)
  await app.assertVisible('#txt-salePurchaseRate-0-netRate');
  await app.assertValue('#txt-salePurchaseRate-0-netRate', '120.00');
  await app.press('Backspace', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.press('Backspace', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.press('Backspace', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.press('Backspace', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.press('Backspace', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.press('Backspace', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.press('1', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.press('1', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.press('2', { target: '#txt-salePurchaseRate-0-netRate' });
  // Net rate 112
  await app.press('Enter', { target: '#txt-salePurchaseRate-0-netRate' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Rate = 112.00 (tax 0% in this GST-unregistered company)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"112.00")]');
  // Amount = 2 x 112 = 224.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"224.00")]');
  await app.screenshot('TC_SALE_260');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
});
