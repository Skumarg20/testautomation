// TC_SALE_329: Multiple additional charges
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-128 (Ajay row 128)
//   - Group: Additional charges
//   - Manual steps: Add multiple charges
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - All charges should calculate correctly
// spec-hash: 70d784d958d6a823
import { test, expect } from '../../lib/fixtures';

test('Multiple additional charges → in QA Garment → open Sale Bill → pick QA_Item_GST12 → All charges should calculate correctly', { tag: ['@TC_SALE_329', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_329', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  // Take QA_Item_GST12 (rate 100)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 2 (goods 200)
  await app.press('2');
  await app.press('Enter');
  await app.sleep(2);
  // Additional Details row 3
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[last()]');
  // Open Select Expense
  await app.press('Space', { note: 'Open Select Expense' });
  await app.waitText('Select Expense');
  await app.sleep(2);
  // Pick Freight - Inward
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="Freight - Inward"]', { insideModal: true, note: 'Pick Freight - Inward' });
  await app.press('Enter');
  await app.sleep(2);
  // Skip %
  await app.press('Enter');
  await app.sleep(1);
  // Freight amount 30
  await app.press('3');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(2);
  // Additional Details row 4
  await app.click('xpath=(//div[@row-index="3"]//div[@col-id="ledgerLinkID"])[last()]');
  // Open Select Expense
  await app.press('Space', { note: 'Open Select Expense' });
  await app.waitText('Select Expense');
  await app.sleep(2);
  // Pick commission
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="commission"]', { insideModal: true, note: 'Pick commission' });
  await app.press('Enter');
  await app.sleep(2);
  // Commission 10 %
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  // Freight - Inward 30.00
  await app.assertVisible('xpath=//div[@row-index="2"][.//div[@col-id="ledgerLinkID" and contains(.,"Freight - Inward")]]//div[@col-id="amount" and contains(.,"30.00")]');
  // commission 10% of 200 = 20.00
  await app.assertVisible('xpath=//div[@row-index="3"][.//div[@col-id="ledgerLinkID" and contains(.,"commission")]]//div[@col-id="amount" and contains(.,"20.00")]');
  // Invoice Value 200 + 30 + 20 = 250.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"250.00")]');
  await app.screenshot('TC_SALE_329');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
});
