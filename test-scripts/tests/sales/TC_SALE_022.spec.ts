// TC_SALE_022: Negative stock not allowed
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-046 (Ajay row 46)
//   - Group: Stock effect
//   - Manual steps: allow negative stock->add item with 0 or neg stock
//   - Needs: any trade
//   - Setting: Stock Negative Allowed = No (set by the test from Sale Bill Setting on the bill; put back to Yes)
//   - Data: QA_Item_NoStock (stock 0)
// Expected:
//   - With Stock Negative Allowed = No, a 0-stock item is refused in the Select Item window (Stock Not Available. Select Another Item) and is not added to the grid
// Destructive: yes
// spec-hash: eeea7bc3dec0e4d4
import { test, expect } from '../../lib/fixtures';

test('Negative stock not allowed → in QA Billing General → open Sale Bill → pick QA_Item_NoStock → With Stock Negative Allowed = No, a 0-stock item is refused in the Se…', { tag: ['@TC_SALE_022', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_022', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Stock Negative Allowed = No'] });
  // Precondition: Stock Negative Allowed = No
  await app.ensureSetting('Stock Negative Allowed = No', { optionalEnv: true, note: 'Precondition: Stock Negative Allowed = No' });
  // New sale bill; Set Transaction Preferences popup opens
  await app.openScreen('sale_bill');
  // Sale Bill Setting (⚙ on the bill) > Stock Negative allowed = No
  await app.formSetting('Stock Negative allowed = No', { note: 'Sale Bill Setting (⚙ on the bill) > Stock Negative allowed = No' });
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Typing opens the Select Item window
  await app.fill('#txt-itemLinkID-0', 'QA', { note: 'Typing opens the Select Item window' });
  await app.waitText('Total no of items');
  // Item with 0 stock
  await app.clickText('QA_Item_NoStock', { insideModal: true, note: 'Item with 0 stock' });
  await app.press('Enter');
  // App says: Stock Not Available. Select Another Item
  await app.waitText('Stock Not Available', { note: 'App says: Stock Not Available. Select Another Item' });
  await app.screenshot('TC_SALE_022');
  await app.assertText('Select Another Item');
  // Item is not put on the line
  await app.assertNotVisible('#txt-quantity-0');
  // Close the Select Item window
  await app.press('Escape', { note: 'Close the Select Item window' });
  // Grid has no QA_Item_NoStock line
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NoStock")]');
  // Restore: close this bill without saving
  await app.closeForm();
  await app.cleanup(async () => {
    // Clean-up: a sale bill, to reach its Settings panel
    await app.openScreen('sale_bill');
    // Clean-up: put Stock Negative allowed back to Yes (runs also when the test fails)
    await app.formSetting('Stock Negative allowed = Yes', { note: 'Clean-up: put Stock Negative allowed back to Yes (runs also when the test fails)' });
  });
});
