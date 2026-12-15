// TC_SALE_089: Discount percentage
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-098 (Ajay row 98)
//   - Group: Discount and scheme
//   - Manual steps: Add item → apply percentage discount
//   - Needs: any trade
//   - Data: QA_Item_GST5 (sale rate 50, opening stock 50)
// Expected:
//   - Item discount 10% on 2 x 60 gives Total Item Disc. 12.00 and Invoice Value 108.00 (no GST in this company)
// spec-hash: 558adad1a60d4cdc
import { test, expect } from '../../lib/fixtures';

test('Discount percentage → in QA Billing General → open Sale Bill → pick QA_Item_GST5 → Item discount 10% on 2 x 60 gives Total Item Disc. 12.00 and Invoice…', { tag: ['@TC_SALE_089', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_089', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  // New sale bill
  await app.openScreen('sale_bill');
  // Close Set Transaction Preferences popup and focus the first Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Typing opens the Select Item window
  await app.fill('#txt-itemLinkID-0', 'QA', { note: 'Typing opens the Select Item window' });
  await app.waitText('Total no of items');
  await app.clickText('QA_Item_GST5', { insideModal: true });
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter');
  // Rate 60
  await app.fill('#txt-salePurchaseRate-0', '60');
  await app.press('Enter');
  // Discount 10 percent
  await app.fill('#txt-discount1-0', '10');
  await app.press('Enter');
  // 10 percent on the line
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  // Discount = 2 x 60 x 10% = 12.00
  await app.assertVisible('xpath=//div[contains(@class,"col-7") and contains(.,"Total Item Disc")]/following-sibling::div[contains(.,"12.00")]');
  // Net = 120 - 12 = 108.00 (GST not enabled in this company, tax 0)
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"108.00")]');
  await app.screenshot('TC_SALE_089');
});
