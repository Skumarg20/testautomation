// TC_GRBI_012: Kirana purchase bill grid shows Product, Packing, M.R.P, Qty, Free, Rate, Amount
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, ui, passed
// Preconditions:
//   - Settings: Control Room > Packing = Yes
//   - Manual steps: Open Purchase > Bill -> Create
//   - KB: onedrive Kirana.docx#1 (Purchase Bill Creation), KIRANA - FIELD STRUCTURE DOCUMENT/Purchase_Bill_1.0.0.xls#1
// Expected:
//   - Header: Party Name, Invoice No., Invoice Date, Entry Date (today), Balance
//   - Grid columns: Product, Packing, M.R.P, Qty, Free, Rate, Disc 1.%, Amount; footer Total : 0 Product and Goods Value
//   - Lower panels: Discount Info (Total Item Disc., Item Disc. 1, Item Disc. 2, Scheme Disc. %), Tax Info (CGST, SGST), Bill Discount and Bill Disc. Amt., Additional Details, Bill Value, Invoice Value; buttons F10 / End Save and Esc Close
// spec-hash: 00982f998dfd5c6a
import { test, expect } from '../../lib/fixtures';

test('Kirana purchase bill grid shows Product, Packing, M.R.P, Qty, Free, Rate, Amount → in QA GST Grocery → Header: Party Name, Invoice No., Invoice Date, Entry Date (today), Ba…', { tag: ['@TC_GRBI_012', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_012', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Grocery', { preconds: ['Packing = Yes'] });
  // Precondition: Packing = Yes
  await app.ensureSetting('Packing = Yes', { optionalEnv: true });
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
  await app.sleep(2);
  // Column Product
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Product"]');
  // Column Packing
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Column M.R.P
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="M.R.P"]');
  // Column Qty
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Qty"]');
  // Column Free
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Free"]');
  // Column Rate
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Rate"]');
  // Column Amount
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Amount"]');
  await app.assertText('Party Name');
  await app.assertText('Invoice No.');
  await app.assertText('Invoice Date');
  await app.assertText('Entry Date');
  await app.assertText('Balance');
  await app.assertText('Total : 0 Product');
  await app.assertText('Goods Value');
  await app.assertText('Discount Info');
  await app.assertText('Total Item Disc.');
  await app.assertText('Scheme Disc.');
  await app.assertText('Tax Info');
  await app.assertText('CGST');
  await app.assertText('SGST');
  await app.assertText('Bill Discount');
  await app.assertText('Additional Details');
  await app.assertText('Invoice Value');
  // F10 / End Save
  await app.assertVisible('xpath=//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]');
  // Esc Close
  await app.assertVisible('xpath=//button[contains(normalize-space(),"Esc") and contains(normalize-space(),"Close")]');
  await app.screenshot('TC_GRBI_012');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
