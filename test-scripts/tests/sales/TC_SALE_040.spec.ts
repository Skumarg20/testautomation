// TC_SALE_040: stock negative allowed to yes
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-191 (Ajay row 191)
//   - Group: Stock effect
//   - Manual steps: enable negative stock allowed->add item with negative stock
//   - Needs: changes tenant settings, xdist group
//   - Setting: Stock Negative Allowed = Yes (company default, checked in the Set Transaction Preferences popup)
//   - Data: QA_Item_NoStock (stock 0)
// Expected:
//   - With Stock Negative Allowed = Yes, a 0-stock item is added to the grid; the app only warns Stock Going In Negative!
// spec-hash: f957ea7c4d985467
import { test, expect } from '../../lib/fixtures';

test('stock negative allowed to yes → in QA Billing General → open Sale Bill → pick QA_Item_NoStock → With Stock Negative Allowed = Yes, a 0-stock item is added to the gri…', { tag: ['@TC_SALE_040', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_040', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Stock Negative Allowed = Yes'] });
  // Precondition: Stock Negative Allowed = Yes
  await app.ensureSetting('Stock Negative Allowed = Yes', { optionalEnv: true, note: 'Precondition: Stock Negative Allowed = Yes' });
  // New sale bill; Set Transaction Preferences popup opens
  await app.openScreen('sale_bill');
  // Stock Negative Allowed = Yes (company default; the bill's own setting, the Set Transaction Preferences popup no longer opens by itself)
  await app.assertValue('select#negativeAllowed', 'Yes', { note: 'Stock Negative Allowed = Yes (company default; the bill\'s own setting, the Set Transaction Preferences popup no longer opens by itself)' });
  // Close the popup and focus the first Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Typing opens the Select Item window
  await app.fill('#txt-itemLinkID-0', 'QA', { note: 'Typing opens the Select Item window' });
  await app.waitText('Total no of items');
  // Item with 0 stock
  await app.clickText('QA_Item_NoStock', { insideModal: true, note: 'Item with 0 stock' });
  await app.press('Enter');
  // Item accepted; cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  // Qty 1 (stock 0)
  await app.press('1', { target: '#txt-quantity-0', note: 'Qty 1 (stock 0)' });
  await app.press('Enter');
  // Warning only
  await app.waitText('Stock Going In Negative');
  await app.screenshot('TC_SALE_040');
  // Item is on the grid
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NoStock")]');
  // Qty 1 kept
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"1.00")]');
  // Invoice value 100.00
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"100.00")]');
});
