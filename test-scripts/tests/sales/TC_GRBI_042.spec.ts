// TC_GRBI_042: Kirana sale bill grid shows Product, Packing, M.R.P, Qty, Rate, Disc %, Amount (no Free column)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, ui, app_defect
// Preconditions:
//   - Manual steps: Sale > Bill -> Create
//   - KB: Kirana.docx#1 (SALE BILL CREATION), Sale_Bill_1.0.0.xls#1 Field Structure
//   - Settings: Ask Party in Retail Billing (#1) = Ask in this company
// Expected:
//   - Header: Party Name, Mobile No., Name, Remark, Bill No., Date, Address, Store, Balance, Due Amount
//   - Grid: Product, Packing, M.R.P, Qty, Rate, Disc %, Amount; no Free column
//   - Lower panels: Discount Info, Tax Info, Bill Disc., Additional Details, Invoice Value; buttons F10 / End Save, Esc Close
// Known issue: yes
// spec-hash: f25bdaf0bdac74f0
import { test, expect } from '../../lib/fixtures';

test('Kirana sale bill grid shows Product, Packing, M.R.P, Qty, Rate, Disc %, Amount… → in QA GST Grocery → Header: Party Name, Mobile No., Name, Remark, Bill No., Date, Address…', { tag: ['@TC_GRBI_042', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_042', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Ask Party in Retail Billing = Ask in this company'] });
  // Precondition: Ask Party in Retail Billing = Ask in this company
  await app.ensureSetting('Ask Party in Retail Billing = Ask in this company', { optionalEnv: true });
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Column Product
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Product"]');
  // Column Packing
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Column M.R.P
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="M.R.P"]');
  // Column Qty
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Qty"]');
  // Column ₹ Amount
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="₹ Amount"]');
  // No Free column
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Free"]');
  await app.assertText('Party Name');
  await app.assertText('Bill No.');
  await app.assertText('Date');
  await app.assertText('Discount Info');
  await app.assertText('Tax Info');
  await app.assertText('Bill Discount');
  await app.assertText('Additional Details');
  await app.assertText('Invoice Value');
  await app.assertText('Save');
  await app.assertText('Close');
  await app.screenshot('TC_GRBI_042');
  // Column Rate
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Rate"]');
  // Column Disc 1.%
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Disc 1.%"]');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
});
