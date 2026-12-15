// TC_SALE_087: Change discounts
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-034 (Ajay row 34)
//   - Group: Discount and scheme
//   - Manual steps: add item ->add discounts->change discounts
//   - Needs: any trade
// Expected:
//   - item amount and invoice should changel
// spec-hash: 29ec177b51d17f14
import { test, expect } from '../../lib/fixtures';

test('Change discounts → in QA Automobile → open Sale Bill → pick QA_Item_GST12 → item amount and invoice should changel', { tag: ['@TC_SALE_087', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_087', verifiedOn: '2026-11-18', createsData: false });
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
  // Go back to Disc 1 of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount1"]');
  await app.sleep(2);
  await app.press('2');
  // Change Disc to 20%
  await app.press('0');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Invoice value recalculated: 2 x 100 less 20% = 160
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"160.00")]');
  // Total item discount 40
  await app.assertText('40.00');
  await app.screenshot('TC_SALE_087_8808');
});
