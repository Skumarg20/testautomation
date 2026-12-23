// TC_SALE_301: and focus on last selected item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-014 (Sale checklist row 14)
//   - Group: Keyboard and navigation
//   - Needs: any trade
// Expected:
//   - Reopening the item list on the next line opens it with the last selected item highlighted (focused)
// spec-hash: ecd010404b02c0bf
import { test, expect } from '../../lib/fixtures';

test('and focus on last selected item → in QA Automobile → open Sale Bill → pick QA_Item_GST5 → pick QA_Item_GST12 → Reopening the item list on the next line opens it with the last selec…', { tag: ['@TC_SALE_301', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_301', verifiedOn: '2026-11-18', createsData: false });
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
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 2
  await app.press('Space', { target: '#txt-itemLinkID-1', note: 'Open the item list on line 2' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // The list opens with QA_Item_GST5 (last selected) highlighted
  await app.assertVisible('xpath=//div[contains(@class,"modal")]//div[contains(@class,"ag-row-selected")][contains(.,"QA_Item_GST5")]');
  await app.screenshot('TC_SALE_301_8808_a');
  // Close the item list
  await app.press('Escape');
  await app.sleep(2);
  // Open the item list on line 2
  await app.press('Space', { target: '#txt-itemLinkID-1', note: 'Open the item list on line 2' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 2 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="1"]//div[contains(.,"QA_Item_GST12")]');
  // Qty 1
  await app.fill('#txt-quantity-1', '1', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 3
  await app.press('Space', { target: '#txt-itemLinkID-2', note: 'Open the item list on line 3' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // The list opens with QA_Item_GST12 (last selected) highlighted
  await app.assertVisible('xpath=//div[contains(@class,"modal")]//div[contains(@class,"ag-row-selected")][contains(.,"QA_Item_GST12")]');
  await app.screenshot('TC_SALE_301_8808');
  // Close the item list
  await app.press('Escape');
  await app.sleep(2);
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
