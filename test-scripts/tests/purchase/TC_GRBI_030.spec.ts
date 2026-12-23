// TC_GRBI_030: Saving a Kirana purchase bill opens the M.R.P Details dialog with purchase and sale panels
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:grocery, mrp, passed
// Preconditions:
//   - Data: item 'Aspirin' HSN 1001, last purchase rate 78.00
//   - Manual steps: Purchase > Bill -> Create -> party -> item -> Qty 10 -> Rate 78 -> F10 / End
//   - KB: Kirana.docx#1 (PURCHASE BILL - While Saving Bill (Business Type - KIRANA), M.R.P Details dialog); template-analysis-transaction.md 8 (transactioninbatch.component.html: Purchase Details / Sale Details)
//   - Data: QA_Item_GST12 instead of Aspirin; QA_Supplier_Reg
// Expected:
//   - Completing a purchase line (Enter after Disc %) opens the M.R.P Details dialog with item name and HSN/SAC
//   - Left panel M.R.P Purchase Details: Pur. Rate 78.00, Cost 78.00, Pur. Deal 0 + 0
//   - Right panel M.R.P Sale Details: M.R.P and editable Sale Rate; table Cost with Deal (Cost, Sale Margin%), Cost w/o Deal (Cost, Sale Margin%), Sale/Pur. margin%, MRP v/s (Purchase%, Rate-A%)
// spec-hash: 9d8fc747e3205787
import { test, expect } from '../../lib/fixtures';

test('Saving a Kirana purchase bill opens the M.R.P Details dialog with purchase and… → in QA GST Grocery → Completing a purchase line (Enter after Disc %) opens the M.R.P Detai…', { tag: ['@TC_GRBI_030', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_030', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  // Supplier list opens
  await app.waitText('Select Party');
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  // Choose manual entry
  await app.clickText('Start Manual Entry', { insideModal: true, note: 'Choose manual entry' });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  await app.press('Q');
  await app.press('A');
  await app.press('G');
  await app.press('3');
  await app.press('0');
  // Invoice date
  await app.press('Enter');
  // To the first product cell
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_Item_GST12
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P as offered
  await app.press('Enter');
  await app.sleep(1.2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  // Rate 78
  await app.press('7');
  await app.press('8');
  // Rate
  await app.press('Enter');
  await app.sleep(1.2);
  // Disc %
  await app.press('Enter');
  // M.R.P Details window
  await app.waitText('M.R.P Details');
  await app.sleep(1.5);
  await app.assertText('Item Name : QA_Item_GST12');
  await app.assertText('HSN/SAC');
  await app.assertText('M.R.P Purchase Details');
  await app.assertText('Pur. Rate');
  await app.assertText('Cost');
  await app.assertText('Pur. Deal');
  await app.assertText('M.R.P Sale Details');
  await app.assertText('Sale Rate');
  await app.assertText('Cost with Deal');
  await app.assertText('Cost w/o Deal');
  await app.assertText('Sale Margin%');
  await app.assertText('MRP v/s');
  await app.assertText('Purchase%');
  await app.assertText('Rate-A%');
  // Pur. Rate / Cost 78.00
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"78.00")]');
  // Sale Rate editable
  await app.assertEnabled('#txtratea');
  await app.screenshot('TC_GRBI_030');
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(0.8);
  await app.press('Enter');
  await app.sleep(1.5);
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
