// TC_SALE_058: Delete Stock Issue entry
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-016 (Stock row 17)
//   - Group: Stock effect
//   - Manual steps: Delete stock issue
//   - Needs: any trade
//   - Data: QA_Item_GST18 with stock 47; the steps save a Stock Issue (Cash Account, 2 x 100) and delete it
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Deleting a Stock Issue adds the stock back (47 -> 45 after the issue, 47 again after the delete)
// Destructive: yes
// spec-hash: 65961797cb3478de
import { test, expect } from '../../lib/fixtures';

test('Delete Stock Issue entry → in QA Billing General → pick QA_Item_GST18 → open Sale Stock Issue → save → Deleting a Stock Issue adds the stock back (47 -> 45 after the issue…', { tag: ['@TC_SALE_058', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_058', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General');
  // Item List
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Item_GST18');
  await app.sleep(2);
  // Read the stock now (was: Stock before: 47; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@row-index][.//div[normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: Stock before: 47; the figure drifts as other tests run)' });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // Sale > Stock Issue (+)
  await app.openScreen('sale_stock_issue', { note: 'Sale > Stock Issue (+)' });
  // Product cell opens Select Item
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Product cell opens Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST18', { insideModal: true });
  await app.press('Enter');
  // Select the 0.00 in Qty
  await app.press('Control+a', { target: '#txt-quantity-0', note: 'Select the 0.00 in Qty' });
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Leave the grid
  await app.clickText('Challan No.');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Saved; Print window
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Item List
  await app.press('Alt+I');
  // Leave the new blank stock issue
  await app.click('#btnYes', { insideModal: true, note: 'Leave the new blank stock issue' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Item_GST18');
  await app.sleep(2);
  // Read the stock again (Stock after the issue: 45)
  await app.readValue('xpath=//div[@row-index][.//div[normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (Stock after the issue: 45)' });
  // Stock moved by -2 as the case expects (was: Stock after the issue: 45)
  await app.assertSame('{ctx.stock_0_0} - 2', '{ctx.stock_0_1}', { note: 'Stock moved by -2 as the case expects (was: Stock after the issue: 45)' });
  // Open the side menu
  await app.click('xpath=//span[contains(@class,"lft-toggle-bar")]');
  await app.sleep(1);
  // Sale > Stock Issue (list)
  await app.clickText('Stock Issue', { note: 'Sale > Stock Issue (list)' });
  await app.waitText('Stock Issue List');
  await app.sleep(3);
  // Three dots on the new issue (Cash Account)
  await app.click('xpath=//div[@row-index][.//div[contains(.,"Cash Account")]]//div[@col-id="1"]//button[3]');
  await app.clickText('Delete');
  await app.waitText('Do you want to delete this');
  // Delete the stock issue
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Delete the stock issue' });
  await app.sleep(3);
  // Issue gone from the list
  await app.assertNotVisible('xpath=//div[@row-index][.//div[contains(.,"Cash Account")]]');
  await app.screenshot('TC_SALE_058_list');
  // Item List
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Item_GST18');
  await app.sleep(2);
  // Read the stock again (Stock added back: 47)
  await app.readValue('xpath=//div[@row-index][.//div[normalize-space()="QA_Item_GST18"]]//div[@col-id="Opening"]', 'stock_0_2', { note: 'Read the stock again (Stock added back: 47)' });
  // Stock moved by +0 as the case expects (was: Stock added back: 47)
  await app.assertSame('{ctx.stock_0_0} + 0', '{ctx.stock_0_2}', { note: 'Stock moved by +0 as the case expects (was: Stock added back: 47)' });
  await app.screenshot('TC_SALE_058');
});
