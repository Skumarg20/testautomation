// TC_SALE_131: Customer change after item entry
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-073 (Ajay row 73)
//   - Group: GST and tax
//   - Manual steps: Add items → change customer
//   - Needs: any trade
//   - Data: QA_Party_Debtor (a Dr balance), QA_Item_GST5
// Expected:
//   - After changing the customer, existing lines stay and totals are recomputed (here unchanged: no party-specific rate/discount, GST off); the header shows the new party balance
// spec-hash: acafe97548d4387b
import { test, expect } from '../../lib/fixtures';

test('Customer change after item entry → in QA Billing General → open Sale Bill → pick QA_Item_GST5 → pick QA_Party → After changing the customer, existing lines stay and totals are recom…', { tag: ['@TC_SALE_131', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_131', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  // New sale bill (party Cash Account)
  await app.openScreen('sale_bill');
  // Close the preferences popup; first Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Opens Select Item
  await app.fill('#txt-itemLinkID-0', 'QA', { note: 'Opens Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST5', { insideModal: true });
  await app.press('Enter');
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter');
  // Rate 50
  await app.fill('#txt-salePurchaseRate-0', '50');
  await app.press('Enter');
  // Disc 10%
  await app.fill('#txt-discount1-0', '10');
  await app.press('Enter');
  // Cash Account: 2 x 50 - 10% = 90.00
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"90.00")]');
  // Change the party after the item
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party');
  await app.waitText('Select Party');
  await app.clickText('QA_Party_Debtor', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Close the Select Item window that opens after the party change
  await app.press('Escape', { note: 'Close the Select Item window that opens after the party change' });
  await app.sleep(2);
  // Party changed
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Line kept
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Rate still 50.00 (no party-specific rate)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"50.00")]');
  // Discount 10%
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  // Invoice value recomputed 90.00
  await app.assertVisible('xpath=//*[contains(@class,"bill-value-text") and contains(.,"90.00")]');
  // Header Balance now shows QA_Party_Debtor's own Dr balance (was a fixed 150.00 Dr; the figure grows as other tests bill this party)
  await app.assertVisible('xpath=//*[not(*)][substring(normalize-space(),string-length(normalize-space())-1)="Dr"][normalize-space()!="0.00 Dr"]', { note: 'Header Balance now shows QA_Party_Debtor\'s own Dr balance (was a fixed 150.00 Dr; the figure grows as other tests bill this party)' });
  await app.screenshot('TC_SALE_131');
});
