// TC_SALE_164: Change item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-024 (Ajay row 24)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: add item->change it to another item
//   - Needs: any trade
// Expected:
//   - item should be updated along with
// spec-hash: 3fe569918888d8fe
import { test, expect } from '../../lib/fixtures';

test('Change item → in QA Automobile → open Sale Bill → pick QA_Item_GST12 → pick QA_Item_GST5 → item should be updated along with', { tag: ['@TC_SALE_164', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_164', verifiedOn: '2026-11-18', createsData: false });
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
  // Rate 100
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // 2 x 100 = 200
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"200.00")]');
  // Go back to the product of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(2);
  // Type the item on line 1
  await app.fill('#txt-itemLinkID-0', 'QA_Item_GST5');
  // Pick it from the item list
  await app.press('Enter', { note: 'Pick it from the item list' });
  await app.sleep(3);
  // Keep qty 2
  await app.press('Enter');
  await app.sleep(2);
  // Rate 50 from the new item
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // Line now shows the new item
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Rate of the new item
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"50.00")]');
  // Amount 2 x 50
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  // Invoice value follows the new item
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  // Old item is gone
  await app.assertNoText('QA_Item_GST12');
  await app.screenshot('TC_SALE_164_8808');
});
