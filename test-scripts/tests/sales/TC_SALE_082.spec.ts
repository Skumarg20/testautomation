// TC_SALE_082: check stock on item list, batch list , item register
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-091 (Sale checklist row 91)
//   - Group: Stock effect
//   - Needs: chemist account
// Expected:
//   - Item list stock of QA_Item_GST12 equals the closing quantity in its Item Register (Item List > F4 > Item Register)
//   - Batch List (Item List > F4 > Batch List) closing quantity of each batch equals the Batch-Wise Stock report quantity
// spec-hash: 4572780f71558384
import { test, expect } from '../../lib/fixtures';

test('check stock on item list, batch list , item register → in QA Chemist → open Report → Item list stock of QA_Item_GST12 equals the closing quantity in its I…', { tag: ['@TC_SALE_082', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_082', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // Item List (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Item list: stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"]', 'stock', { note: 'Item list: stock of QA_Item_GST12' });
  // Select QA_Item_GST12
  await app.click('xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Product"]', { note: 'Select QA_Item_GST12' });
  await app.sleep(1);
  // F4 Ledger: the app offers Item Register / Batch List
  await app.press('F4', { note: 'F4 Ledger: the app offers Item Register / Batch List' });
  await app.waitText('Batch List');
  await app.sleep(1);
  // Batch List
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Batch List"]', { insideModal: true, note: 'Batch List' });
  await app.waitText('Select Batch');
  await app.sleep(3);
  // Remember batch QAB3 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB3"]]//div[@col-id="multiunitdetails"]', 'qab3', { note: 'Remember batch QAB3 closing quantity now (other runs change it)' });
  // Remember batch QAB2 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB2"]]//div[@col-id="multiunitdetails"]', 'qab2', { note: 'Remember batch QAB2 closing quantity now (other runs change it)' });
  // Remember batch QAB1 closing quantity now (other runs change it)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QAB1"]]//div[@col-id="multiunitdetails"]', 'qab1', { note: 'Remember batch QAB1 closing quantity now (other runs change it)' });
  await app.screenshot('TC_SALE_082_batchlist');
  // Close the batch list
  await app.press('Escape', { note: 'Close the batch list' });
  await app.sleep(2);
  // Select QA_Item_GST12
  await app.click('xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Product"]', { note: 'Select QA_Item_GST12' });
  await app.sleep(1);
  // F4 Ledger: the app offers Item Register / Batch List
  await app.press('F4', { note: 'F4 Ledger: the app offers Item Register / Batch List' });
  await app.waitText('Batch List');
  await app.sleep(1);
  // Item Register
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Item Register"]', { insideModal: true });
  await app.waitText('Stock Summary : QA_Item_GST12');
  await app.sleep(4);
  // Item register: closing quantity after the last entry equals the item list stock
  await app.assertValue('xpath=(//div[@role="row" and @row-index]//div[@col-id="closing" and normalize-space()!=""])[last()]', '{ctx.stock}', { note: 'Item register: closing quantity after the last entry equals the item list stock' });
  await app.screenshot('TC_SALE_082_register');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  await app.openScreen('report');
  await app.sleep(3);
  // Report > Inventory Report
  await app.clickText('Inventory Report');
  await app.sleep(2);
  // Batch-Wise Stock report
  await app.clickText('Batch-Wise Stock', { note: 'Batch-Wise Stock report' });
  await app.waitText('Select Company');
  await app.sleep(2);
  // Tick company QA_Agency
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="QA_Agency"]]//span[contains(@class,"ag-icon-checkbox-unchecked")]', { insideModal: true });
  // Ok
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.waitText('Grand Total');
  await app.sleep(3);
  // Batch-Wise Stock QAB3 = Batch List closing qty
  await app.assertValue('xpath=//div[@role="row" and @row-index][.//div[@col-id="Batch" and normalize-space()="QAB3"]][.//div[@col-id="Description" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Quantity"]', '{ctx.qab3}', { note: 'Batch-Wise Stock QAB3 = Batch List closing qty' });
  // Batch-Wise Stock QAB2 = Batch List closing qty
  await app.assertValue('xpath=//div[@role="row" and @row-index][.//div[@col-id="Batch" and normalize-space()="QAB2"]][.//div[@col-id="Description" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Quantity"]', '{ctx.qab2}', { note: 'Batch-Wise Stock QAB2 = Batch List closing qty' });
  // Batch-Wise Stock QAB1 = Batch List closing qty
  await app.assertValue('xpath=//div[@role="row" and @row-index][.//div[@col-id="Batch" and normalize-space()="QAB1"]][.//div[@col-id="Description" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Quantity"]', '{ctx.qab1}', { note: 'Batch-Wise Stock QAB1 = Batch List closing qty' });
  await app.screenshot('TC_SALE_082_batchwise');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
});
