// TC_GRBI_213: Counter Sale line saved immediately reduces stock; deleting the line restores it
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, counter-sale, stock, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Data: an item with stock 10
//   - Manual steps: Alt+A -> customer 1: add the item Qty 4 -> check stock -> select the line -> Delete -> check stock
//   - KB: verification-backend-2026-11-02.md 4.1 (CounterSale DAL save calls UpdateStock TrnType 4), API POST CounterSale/Delete (writes CounterSale, BatchMaster, BatchStoreItemWiseStockNew), careportal:297032 ('In order to delete item from the counter sale, the user click on Delete tab')
// Expected:
//   - Stock shows 6 after the counter sale line is added
//   - After Delete the line is removed and stock is back to 10
// Destructive: yes
// spec-hash: ad344eb48aa188f8
import { test, expect } from '../../lib/fixtures';

test('Counter Sale line saved immediately reduces stock; deleting the line restores it → in QA Grocery → pick QA_Item_GST12 → Stock shows 6 after the counter sale line is added', { tag: ['@TC_GRBI_213', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_213', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Counter Sale = Yes'] });
  // Precondition: Counter Sale = Yes
  await app.ensureSetting('Counter Sale = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's0', { note: 'Stock of QA_Item_GST12' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Counter Sale
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  await app.assertValue('#txt-Customer-0', '1');
  // Customer 1
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Opens the item list
  await app.press('Enter', { note: 'Opens the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P lot if asked
  await app.press('Enter', { optional: true });
  await app.sleep(2);
  await app.press('Control+a');
  // Qty 4
  await app.press('4');
  await app.press('Enter');
  await app.sleep(3);
  // Line stored for customer 1
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]');
  await app.press('Escape');
  await app.clickText('No', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave Counter Sale
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock down by 4 right after the line (no bill)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0-4}"]', { note: 'Stock down by 4 right after the line (no bill)' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Select the line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Select the line' });
  // Delete the line
  await app.click('xpath=//div[@row-index="0"]//*[contains(@class,"delete") or normalize-space()="Delete" or contains(@title,"Delete")]');
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Line gone
  await app.assertNotVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Stock back after delete
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"][normalize-space(.)="{ctx.s0}"]', { note: 'Stock back after delete' });
  await app.screenshot('TC_GRBI_213');
});
