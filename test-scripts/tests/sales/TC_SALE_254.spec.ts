// TC_SALE_254: Check if Billing Rate is Zero is working properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-070 (Sale checklist row 70)
//   - Group: General
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Indicate if Billing Rate is Zero #1 (Sale) = Indicate On Item
// Expected:
//   - With Indicate if Billing Rate is Zero = Indicate On Item, entering rate 0 on a line asks "Are you sure you want to go with 0 rate?"; No returns to the rate, Yes keeps 0
// spec-hash: ea7fd1f84be8cecb
import { test, expect } from '../../lib/fixtures';

test('Check if Billing Rate is Zero is working properly → in QA Garment → set Indicate if Billing Rate is Zero #1 = Indica… → With Indicate if Billing Rate is Zero = Indicate On Item, entering ra…', { tag: ['@TC_SALE_254', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_254', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Indicate if Billing Rate is Zero #1 #1 = Indicate On Item'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Indicate if Billing Rate is Zero #1 #1 = Indicate On Item
  await app.ensureSetting('Indicate if Billing Rate is Zero #1 #1 = Indicate On Item', { optionalEnv: true });
  await app.ensureSetting('Indicate if Billing Rate is Zero #1 = Indicate On Item');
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
  // Sale rate 0
  await app.fill('#txt-salePurchaseRate-0', '0');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  // Zero-rate confirmation on the item
  await app.waitText('Are you sure you want to go with 0 rate');
  // No - back to the rate
  await app.click('#btnNo', { insideModal: true });
  // Focus stays in the Sale Rate cell
  await app.assertValue('#txt-salePurchaseRate-0', '0');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.waitText('Are you sure you want to go with 0 rate');
  // Yes - keep rate 0
  await app.click('#btnYes', { insideModal: true });
  // Line at rate 0
  await app.expectTotal('invoice_value=0');
  await app.screenshot('TC_SALE_254');
});
