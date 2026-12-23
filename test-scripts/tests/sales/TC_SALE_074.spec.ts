// TC_SALE_074: Sell item with negative stock allowed
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-035 (Stock row 35)
//   - Group: Stock effect
//   - Manual steps: Enable negative stock setting → Sell more than stock
//   - Needs: changes tenant settings, xdist group
//   - Stock Negative allowed = Yes (Settings > Sale Bill Setting; already Yes in QA Grocery)
//   - Steps pick the item by its place in the item list (ArrowDown)
// Expected:
//   - Item stock goes negative and is shown accordingly
// Destructive: yes
// spec-hash: 23ba57dd5db67b38
import { test, expect } from '../../lib/fixtures';

test('Sell item with negative stock allowed → in QA Grocery → pick QA_Item_Exempt → pick QA_Cust074 → save → Item stock goes negative and is shown accordingly', { tag: ['@TC_SALE_074', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_074', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('Sample Item');
  await app.sleep(2);
  // Search QA_Item_Exempt (new QA_ items now come first in the list)
  await app.fill('input#searchItems', 'QA_Item_Exempt', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_Exempt")]');
  // Pick QA_Item_Exempt
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_Exempt' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('2', { target: '#txt-unitToEnteredValue-0' });
  await app.press('5', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 25
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  // Warning only; line is kept (negative stock allowed)
  await app.waitText('Stock Going In Negative', { note: 'Warning only; line is kept (negative stock allowed)' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // 25 x 30 on the bill
  await app.assertText('750.00');
  // Customer Name (mandatory in QA Grocery)
  await app.fill('[formcontrolname="PatientName"]', 'QA_Cust074');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved
  await app.waitText('Sale Bill Saved Successfully');
  await app.waitText('Select Format');
  // Close print popup; a new bill opens
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list on the new bill
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list on the new bill' });
  // Item list loaded (it keeps the last search)
  await app.waitText('QA_Item_Exempt');
  await app.sleep(1);
  // QA_Item_Exempt stock now shows a negative value
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_Exempt")]/div[@col-id="Opening"][contains(.,"-")]', { note: 'QA_Item_Exempt stock now shows a negative value' });
  await app.screenshot('TC_SALE_074');
});
