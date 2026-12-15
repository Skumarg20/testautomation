// TC_SALE_075: If stock negative is off make store user should not able to enter stock greater then available stock(skip it negative stock setting is off)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-019 (Sale checklist row 19)
//   - Group: Stock effect
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Control Room > Stock Negative > Stock Negative allowed = No (company default; no step action reaches this sub-card)
// Expected:
//   - With Stock Negative allowed = No, a quantity above the available stock is refused: the app shows Salable Stock <n>. and keeps at most the available quantity
// spec-hash: e728c2f9650507ed
import { test, expect } from '../../lib/fixtures';

test('If stock negative is off make store user should not able to enter stock greater… → in QA Garment → open Sale Bill → With Stock Negative allowed = No, a quantity above the available stoc…', { tag: ['@TC_SALE_075', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_075', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Stock Negative allowed = No'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Stock Negative allowed = No
  await app.ensureSetting('Stock Negative allowed = No', { optionalEnv: true, note: 'Precondition: Stock Negative allowed = No' });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST5 (stock below 100)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (stock below 100)' });
  await app.press('5', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  // Quantity 500 (more than the stock)
  await app.press('0', { target: '#txt-quantity-0', note: 'Quantity 500 (more than the stock)' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // App message: Salable Stock <n>.
  await app.waitText('Salable Stock', { note: 'App message: Salable Stock <n>.' });
  // Quantity 500 is not kept on the line
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"500.00")]');
  await app.screenshot('TC_SALE_075');
});
