// TC_SALE_171: Blank quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-064 (Ajay row 64)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Add item → remove quantity → save
//   - Needs: any trade
// Expected:
//   - Quantity validation should appear
// Destructive: yes
// spec-hash: 1ce3f3e9f37c8102
import { test, expect } from '../../lib/fixtures';

test('Blank quantity → in QA Automobile → open Sale Bill → pick QA_Item_GST12 → save → Quantity validation should appear', { tag: ['@TC_SALE_171', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_171', verifiedOn: '2026-11-18', createsData: true });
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
  // Go back to qty of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(2);
  // Remove the quantity
  await app.press('Backspace');
  await app.sleep(1);
  await app.press('Enter');
  // Quantity validation message
  await app.waitText('Quantity Should Be Greater Than 0', { timeoutMs: 8000 });
  await app.sleep(4);
  // Try to save the bill
  await app.press('F10');
  // Save is refused
  await app.waitText('Please Remove QA_Item_GST12 Item And Add Again', { timeoutMs: 8000 });
  // Still on the bill (not saved)
  await app.assertVisible('[formcontrolname="ledgerName"]');
  await app.screenshot('TC_SALE_171_8808');
});
