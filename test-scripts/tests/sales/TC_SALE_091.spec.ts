// TC_SALE_091: Discount greater than amount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-100 (Ajay row 100)
//   - Group: Discount and scheme
//   - Manual steps: Apply discount greater than item amount
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - System should validate/prevent invalid amount
// spec-hash: 826859cea050f3ba
import { test, expect } from '../../lib/fixtures';

test('Discount greater than amount → in QA Garment → open Sale Bill → System should validate/prevent invalid amount', { tag: ['@TC_SALE_091', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_091', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST5 (rate 50)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (rate 50)' });
  // Quantity 2 (amount 100)
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-discount1-0' });
  await app.press('5', { target: '#txt-discount1-0' });
  // Try discount 150 % (more than the amount)
  await app.press('0', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // 150 % is not accepted
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"150")]');
  // The third digit is refused; discount stays 15 %
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"15.00")]');
  // Invoice never goes negative (100 - 15 % = 85)
  await app.expectTotal('total_disc=15, invoice_value=85');
  await app.screenshot('TC_SALE_091');
});
