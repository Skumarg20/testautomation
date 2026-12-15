// TC_SALE_078: Check Real time stock updatation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-031 (Sale checklist row 31)
//   - Group: Stock effect
//   - Needs: any trade
//   - Data: QA_Item_GST12 stock 100 before the run (purchase QA-P1)
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Saving a sale bill reduces the item stock shown in Master > Item list at once (qty 1 sold: 100 -> 99)
// Destructive: yes
// spec-hash: 1cf823d8cc3f584f
import { test, expect } from '../../lib/fixtures';

test('Check Real time stock updatation → in QA Automobile → open Item → open Sale Bill → pick QA_Item_GST12 → save → Saving a sale bill reduces the item stock shown in Master > Item list…', { tag: ['@TC_SALE_078', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_078', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile');
  await app.openScreen('item');
  // Read the stock now (was: Item list: QA_Item_GST12 stock 100 before the sale; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: Item list: QA_Item_GST12 stock 100 before the sale; the figure drifts as other tests run)' });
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
  await app.sleep(2);
  // Pick it from the item list
  await app.press('Enter', { note: 'Pick it from the item list' });
  await app.sleep(3);
  // Qty 1
  await app.press('1');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Rate 100
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  // Save the bill
  await app.press('F10');
  // Saved; print popup opens
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next empty bill
  await app.closeForm();
  await app.openScreen('item');
  await app.sleep(3);
  // Read the stock again (Stock is 99 right after saving (real-time update))
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (Stock is 99 right after saving (real-time update))' });
  // Stock moved by -1 as the case expects (was: Stock is 99 right after saving (real-time update))
  await app.assertSame('{ctx.stock_0_0} - 1', '{ctx.stock_0_1}', { note: 'Stock moved by -1 as the case expects (was: Stock is 99 right after saving (real-time update))' });
  await app.screenshot('TC_SALE_078_8808');
});
