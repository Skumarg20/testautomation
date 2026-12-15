// TC_SALE_261: check loss indication window
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-094 (Sale checklist row 94)
//   - Group: General
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Control Room > Loss Indication (Configure) > Net Loss and Margin Loss Indication Required? = Indicate (default)
// Expected:
//   - Selling below cost opens the loss indication window (Cost, Cost + Margin, Value, Loss Amt., Net Loss %) with Yes (accept) and No (back to the rate)
// spec-hash: 20ea4455459c8868
import { test, expect } from '../../lib/fixtures';

test('check loss indication window → in QA Garment → open Sale Bill → Selling below cost opens the loss indication window (Cost, Cost + Mar…', { tag: ['@TC_SALE_261', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_261', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Loss Indication > Net Loss and Margin Loss Indication Required? = Indicate'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Loss Indication > Net Loss and Margin Loss Indication Required? = Indicate
  await app.ensureSetting('Loss Indication > Net Loss and Margin Loss Indication Required? = Indicate', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST5 (sale rate 50)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (sale rate 50)' });
  // Quantity 3
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  // Sale rate 1 (below cost)
  await app.fill('#txt-salePurchaseRate-0', '1');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  // Loss indication window opens
  await app.waitText('Net Loss');
  await app.assertText('Cost + Margin');
  await app.assertText('Loss Amt.');
  // Loss Amt. = cost 120 (3 x 40) - value 3 = 117.00
  await app.assertText('117.00');
  // Net Loss 97.50 %
  await app.assertText('97.50%');
  // Indicate: Yes accepts the loss
  await app.assertVisible('#btnYes');
  // No: go back to the rate
  await app.click('#btnNo', { insideModal: true });
  // Focus is back in the Sale Rate cell
  await app.assertValue('#txt-salePurchaseRate-0', '1');
  // Enter the same rate again
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.waitText('Net Loss');
  // Accept the loss
  await app.click('#btnYes', { insideModal: true });
  // Rate 1 is kept (3 x 1)
  await app.expectTotal('invoice_value=3');
  await app.screenshot('TC_SALE_261');
});
