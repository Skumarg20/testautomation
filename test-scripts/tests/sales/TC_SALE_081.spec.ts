// TC_SALE_081: Negative Cases Checks in Transactions Times.With Item Wise Negative Conditions Also
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-080 (Sale checklist row 80)
//   - Group: Stock effect
//   - Needs: any trade
//   - Setting: Stock Negative Allowed = Item wise (set by the test from Sale Bill Setting on the bill; put back to Yes)
//   - Data: QA_Item_NoStock (stock 0)
// Expected:
//   - Stock Negative Allowed = Item wise: an item whose own Negative flag allows it (default) can go negative with only a Stock Going In Negative! warning; an item whose flag forbids it should be refused (not testable here)
// Destructive: yes
// spec-hash: 7a2805a68a1d6629
import { test, expect } from '../../lib/fixtures';

test('Negative Cases Checks in Transactions Times.With Item Wise Negative Conditions… → in QA Billing General → open Sale Bill → Stock Negative Allowed = Item wise: an item whose own Negative flag a…', { tag: ['@TC_SALE_081', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_081', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Stock Negative Allowed = Item wise'] });
  // Precondition: Stock Negative Allowed = Item wise
  await app.ensureSetting('Stock Negative Allowed = Item wise', { optionalEnv: true, note: 'Precondition: Stock Negative Allowed = Item wise' });
  // New sale bill; Set Transaction Preferences popup opens
  await app.openScreen('sale_bill');
  // Sale Bill Setting (⚙ on the bill) > Stock Negative allowed = Item wise
  await app.formSetting('Stock Negative allowed = Item wise', { note: 'Sale Bill Setting (⚙ on the bill) > Stock Negative allowed = Item wise' });
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Typing opens the Select Item window
  await app.fill('#txt-itemLinkID-0', 'QA', { note: 'Typing opens the Select Item window' });
  await app.waitText('Total no of items');
  // Item with 0 stock; its own Negative flag is the default (not shown on the item form)
  await app.clickText('QA_Item_NoStock', { insideModal: true, note: 'Item with 0 stock; its own Negative flag is the default (not shown on the item form)' });
  await app.press('Enter');
  // Item accepted
  await app.assertVisible('#txt-quantity-0');
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter');
  // Warning only
  await app.waitText('Stock Going In Negative');
  await app.screenshot('TC_SALE_081');
  // Qty 1 kept
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"1.00")]');
  // Restore: Close (Esc) the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.openScreen('dashboard');
  await app.cleanup(async () => {
    // Clean-up: a sale bill, to reach its Settings panel
    await app.openScreen('sale_bill');
    // Clean-up: put Stock Negative allowed back to Yes (runs also when the test fails)
    await app.formSetting('Stock Negative allowed = Yes', { note: 'Clean-up: put Stock Negative allowed back to Yes (runs also when the test fails)' });
  });
});
