// TC_SALE_188: check item and bill dscount add, modify, remove
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-092 (Sale checklist row 92)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Needs: any trade
// Expected:
//   - Item discount: add 10% -> invoice 90, modify to 20% -> 80, remove (0) -> invoice 100
// spec-hash: bd979bab12c29fde
import { test, expect } from '../../lib/fixtures';

test('check item and bill dscount add, modify, remove → in QA Automobile → open Sale Bill → pick QA_Item_GST5 → Item discount: add 10% -> invoice 90, modify to 20% -> 80, remove (0)…', { tag: ['@TC_SALE_188', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_188', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate 50
  await app.press('Enter');
  await app.sleep(2);
  // Add item discount 10%
  await app.fill('#txt-discount1-0', '10', { insideModal: true });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(3);
  // Invoice value 90 (100 - 10%)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"90.00")]');
  // Disc 1 shows 10.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  await app.screenshot('TC_SALE_188_8808_add');
  // Back to the discount cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount1"]');
  await app.sleep(2);
  // Modify item discount to 20%
  await app.fill('#txt-discount1-0', '20', { insideModal: true });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(3);
  // Invoice value 80
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"80.00")]');
  await app.screenshot('TC_SALE_188_8808_mod');
  // Back to the discount cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount1"]');
  await app.sleep(2);
  // Remove the item discount
  await app.fill('#txt-discount1-0', '0', { insideModal: true });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(3);
  // Invoice value back to 100
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  await app.screenshot('TC_SALE_188_8808');
  // Close the bill (Esc Close button)
  await app.click('xpath=//button[contains(.,"Close") and contains(.,"Esc")]');
  await app.sleep(2);
  // Exit without saving
  await app.click('#btnYes', { insideModal: true });
  // The bill is cleared to a new empty bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Close the party window
  await app.press('Escape');
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.waitText('Net Sale');
});
