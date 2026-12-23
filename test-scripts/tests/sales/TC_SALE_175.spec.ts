// TC_SALE_175: Delete first item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-105 (Ajay row 105)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Add 3 items → delete first
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Remaining items and totals should remain correct
// spec-hash: e6ed0b5bacd0f5ed
import { test, expect } from '../../lib/fixtures';

test('Delete first item → in QA Garment → open Sale Bill → Remaining items and totals should remain correct', { tag: ['@TC_SALE_175', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_175', verifiedOn: '2026-11-18', createsData: false });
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
  // Line 1 QA_Item_GST12 (100)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Open the item list on line 2
  await app.press('Enter', { target: '#txt-tmp_barcode-1', note: 'Open the item list on line 2' });
  await app.waitText('Select Item');
  // Line 2 QA_Item_GST5 (50)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.press('Enter', { target: '#txt-free-1' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.press('Enter', { target: '#txt-discount1-1' });
  // Open the item list on line 3
  await app.press('Enter', { target: '#txt-tmp_barcode-2', note: 'Open the item list on line 3' });
  await app.waitText('Select Item');
  // Line 3 QA_Item_Exempt (100)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_Exempt"]', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-2' });
  // 3 lines 100 + 50 + 100
  await app.expectTotal('invoice_value=250');
  // Delete icon on line 1 (QA_Item_GST12)
  await app.click('#Griddeletetbtn0');
  await app.waitText('Do you want to delete this');
  await app.assertText('QA_Item_GST12');
  // Confirm Yes
  await app.click('#btnYes', { insideModal: true });
  // QA_Item_GST5 is now line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // QA_Item_Exempt is line 2
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Exempt")]');
  // The deleted item is gone
  await app.assertNotVisible('xpath=//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Total 50 + 100 = 150
  await app.expectTotal('invoice_value=150');
  await app.assertText('Total : 2 Product');
  await app.screenshot('TC_SALE_175');
});
