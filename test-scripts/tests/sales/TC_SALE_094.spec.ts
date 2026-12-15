// TC_SALE_094: Discount after rate change
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-103 (Ajay row 103)
//   - Group: Discount and scheme
//   - Manual steps: Add discount → change rate
//   - Needs: any trade
// Expected:
//   - Discount and invoice total should recalculate
// spec-hash: 134428442da75ca7
import { test, expect } from '../../lib/fixtures';

test('Discount after rate change → in QA Automobile → open Sale Bill → pick QA_Item_GST12 → Discount and invoice total should recalculate', { tag: ['@TC_SALE_094', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_094', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('role=button:Close', { insideModal: true });
  // From the date field Enter opens the party list
  await app.press('Enter', { note: 'From the date field Enter opens the party list' });
  await app.waitText('Select Party');
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Type the item on line 1
  await app.fill('#txt-itemLinkID-0', 'QA_Item_GST12');
  // Pick it from the item list
  await app.press('Enter', { note: 'Pick it from the item list' });
  await app.sleep(3);
  // Qty 2
  await app.press('2');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Rate 100 from the item master
  await app.press('Enter');
  await app.sleep(2);
  await app.press('1');
  // Disc 10%
  await app.press('0');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Invoice value 2 x 100 less 10% = 180
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"180.00")]');
  // Go back to the rate of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(2);
  await app.press('1');
  await app.press('2');
  // Change rate to 120
  await app.press('0');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Line amount 2 x 120 = 240
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"240.00")]');
  // Invoice value 240 less 10% (24) = 216
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"216.00")]');
  // Discount recalculated to 24
  await app.assertText('24.00');
  await app.screenshot('TC_SALE_094_8808');
});
