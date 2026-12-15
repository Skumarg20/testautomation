// TC_SALE_023: Negative quantity
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-049 (Ajay row 49)
//   - Group: Stock effect
//   - Manual steps: add item->put quantity in negative
//   - Needs: any trade
//   - Steps pick the item by its place in the item list (ArrowDown): QA_Item_Exempt, QA_Item_GST12, QA_Item_GST5, Sample Item
// Expected:
//   - warning should show and further process should not be allowed
// spec-hash: f15929a0baac0c6b
import { test, expect } from '../../lib/fixtures';

test('Negative quantity → in QA Grocery → pick QA_Item_GST12 → warning should show and further process should not be allowed', { tag: ['@TC_SALE_023', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_023', verifiedOn: '2026-11-19', createsData: false });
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
  // Search QA_Item_GST12 (new QA_ items now come first in the list)
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // QA_Item_GST12
  await app.press('Enter', { target: '#searchItems' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('-', { target: '#txt-unitToEnteredValue-0' });
  await app.press('2', { target: '#txt-unitToEnteredValue-0' });
  // Quantity -2, Enter
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  // Warning shown
  await app.waitText('Quantity Should Be Greater Than 0');
  // Cursor stays on the quantity cell: the line is not accepted
  await app.assertVisible('#txt-unitToEnteredValue-0');
  await app.screenshot('TC_SALE_023');
});
