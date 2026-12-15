// TC_SALE_071: Create return for item not in stock
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-030 (Stock row 30)
//   - Group: Stock effect
//   - Manual steps: Return without current stock available
//   - Needs: any trade
//   - Item QA_Item_ZeroStock exists with stock 0 (created for this case: PCS, HSN 12345678, GST Sale - 12%, Sale Rate 80, no opening)
// Expected:
//   - System still allows the return (saved)
//   - Stock of the item is added even though it was zero before
// Known issue: yes
// Destructive: yes
// spec-hash: 7c72d97c41073a5a
import { test, expect } from '../../lib/fixtures';

test('Create return for item not in stock → in QA Automobile → pick QA_Item_ZeroStock → open Sale Return → save → System still allows the return (saved)', { tag: ['@TC_SALE_071', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_071', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_ZeroStock
  await app.fill('placeholder=Search here..', 'QA_Item_ZeroStock');
  await app.sleep(3);
  // Before: QA_Item_ZeroStock has no stock (0 or less)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and contains(.,"QA_Item_ZeroStock")]]//div[@col-id="Opening" and number(translate(normalize-space(.),",Â ",""))<=0]', { note: 'Before: QA_Item_ZeroStock has no stock (0 or less)' });
  // Dashboard
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_return');
  await app.sleep(2);
  // Party Cash Account -> Bill Details popup
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  // Close Bill Details: return without a bill
  await app.press('Escape');
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_ZeroStock
  await app.fill('input#searchItems', 'QA_Item_ZeroStock', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_ZeroStock
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_ZeroStock")]');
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
  // Return value 80
  await app.assertVisible('xpath=//div[contains(.,"Invoice Value") and contains(.,"80.00")]');
  // Save the return
  await app.press('F10');
  // No stock warning; Mode of Payment opens
  await app.waitText('Mode Of Payment', { note: 'No stock warning; Mode of Payment opens' });
  // Refund in cash
  await app.click('role=button:SAVE', { insideModal: true });
  // Bill saved; Print popup
  await app.waitText('Select Format');
  // Close the Print popup
  await app.press('Escape');
  await app.sleep(2);
  // Close the new bill's party window
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_ZeroStock
  await app.fill('placeholder=Search here..', 'QA_Item_ZeroStock');
  await app.sleep(3);
  // After: stock went up (the returned qty was added)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and contains(.,"QA_Item_ZeroStock")]]//div[@col-id="Opening" and number(translate(normalize-space(.),",Â ",""))>0]', { note: 'After: stock went up (the returned qty was added)' });
  await app.screenshot('TC_SALE_071_8808');
});
