// TC_SALE_304: check alt+f10 profit window
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-093 (Sale checklist row 93)
//   - Group: Keyboard and navigation
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Alt+F10 on a product line of the sale bill shows the profit window: Cost, Value, Profit and Net Profit % of the bill
// spec-hash: f78f11b4cfc48e5c
import { test, expect } from '../../lib/fixtures';

test('check alt+f10 profit window → in QA Garment → open Sale Bill → Alt+F10 on a product line of the sale bill shows the profit window: C…', { tag: ['@TC_SALE_304', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_304', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST12 (rate 100)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 (rate 100)' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Alt+F10 on the bill
  await app.press('Alt+F10', { target: '#txt-tmp_barcode-1' });
  // Profit window (Details)
  await app.waitText('Net Profit');
  await app.assertText('Cost');
  await app.assertText('Profit');
  // Value = bill value 100
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="100"]');
  // Close the window
  await app.press('Escape');
  await app.assertNoText('Net Profit');
  await app.screenshot('TC_SALE_304');
});
