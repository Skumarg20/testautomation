// TC_SALE_110: amount cal in bill-rate*qty
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-217 (Ajay row 217)
//   - Group: Discount and scheme
//   - Manual steps: set amount calculation as rate*qty->add item->apply discounts
//   - Needs: any trade
//   - Setting: Amount Calculation on Billing (#1, sale) = Rate * Quantity
// Expected:
//   - Amount column shows rate x qty (120.00) without the discount; discount 12.00 reduces only the invoice value (108.00)
// spec-hash: e8f36ff91b0a86cb
import { test, expect } from '../../lib/fixtures';

test('amount cal in bill-rate*qty → in QA Billing General → set Amount Calculation on Billing #1 = Rate * Qu… → open Sale Bill → Amount column shows rate x qty (120.00) without the discount; discoun…', { tag: ['@TC_SALE_110', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_110', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['sale) = Rate * Quantity'] });
  // Precondition: sale) = Rate * Quantity
  await app.ensureSetting('sale) = Rate * Quantity', { optionalEnv: true });
  // Sale bill Amount column = rate x qty
  await app.ensureSetting('Amount Calculation on Billing #1 = Rate * Quantity');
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
  // Amount column = 2 x 60 = 120.00, discount not taken off
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"120.00")]');
  // Discount = 2 x 60 x 10% = 12.00
  await app.assertVisible('xpath=//div[contains(@class,"col-7") and contains(.,"Total Item Disc")]/following-sibling::div[contains(.,"12.00")]');
  // Net = 120 - 12 = 108.00 (GST not enabled in this company, tax 0)
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"108.00")]');
  await app.screenshot('TC_SALE_110');
});
