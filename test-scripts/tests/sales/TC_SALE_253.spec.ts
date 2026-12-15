// TC_SALE_253: Check Cursor Wait on (All/Qty) are working properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-058 (Sale checklist row 58)
//   - Group: General
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Cursor wait on (Sale Bill Setting > Basic Setting) is All before and after the steps
// Expected:
//   - Cursor wait on = Quantity: after the item, Enter on Qty moves the cursor to the next line (Free, Rate, Disc are skipped)
//   - Cursor wait on = All: Enter moves through Qty, Free, Rate and Disc 1.% before the next line
// Destructive: yes
// spec-hash: a4212afbc2061a71
import { test, expect } from '../../lib/fixtures';

test('Check Cursor Wait on (All/Qty) are working properly → in QA Garment → open Sale Bill → Cursor wait on = Quantity: after the item, Enter on Qty moves the cur…', { tag: ['@TC_SALE_253', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_253', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  // Basic Setting: Cursor wait on = Quantity
  await app.select('#txtCursorshouldwait', 'Quantity');
  await app.press('Escape');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST5
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5' });
  // Cursor waits on Qty
  await app.assertVisible('#txt-quantity-0');
  // Enter on Qty
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Quantity: the cursor skips Free/Rate/Disc and goes to the next line
  await app.assertVisible('#txt-tmp_barcode-1');
  await app.assertNotVisible('#txt-salePurchaseRate-0');
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  // Cursor wait on = All
  await app.select('#txtCursorshouldwait', 'All');
  await app.press('Escape');
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
  // Open the item list for line 2
  await app.press('Enter', { note: 'Open the item list for line 2' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST12
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12' });
  // Enter on Qty
  await app.press('Enter', { target: '#txt-quantity-1' });
  // All: the cursor stops on Free
  await app.assertVisible('#txt-free-1');
  await app.press('Enter', { target: '#txt-free-1' });
  // then on Rate
  await app.assertVisible('#txt-salePurchaseRate-1');
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  // then on Disc 1.%
  await app.assertVisible('#txt-discount1-1');
  await app.press('Enter', { target: '#txt-discount1-1' });
  // then the next line
  await app.assertVisible('#txt-tmp_barcode-2');
  // 50 + 100
  await app.expectTotal('invoice_value=150');
  await app.screenshot('TC_SALE_253');
});
