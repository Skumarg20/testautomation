// TC_SALE_160: Sale bill without customer
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-005 (Ajay row 5)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: from setting enable customer name and mandatory-> make bill without entering customer -> save
//   - Needs: changes tenant settings, xdist group
//   - Customer Name = Yes (Control Room; also 'Require Customer Name?' in Set Transaction Preferences). Already Yes in QA Grocery, not changed
//   - Steps pick the item by its place in the item list (ArrowDown)
// Expected:
//   - Bill should not save and a warning must show
// Destructive: yes
// spec-hash: b958ef0f2dc3715a
import { test, expect } from '../../lib/fixtures';

test('Sale bill without customer → in QA Grocery → set Customer Name = Yes → pick QA_Item_GST12 → save → Bill should not save and a warning must show', { tag: ['@TC_SALE_160', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_160', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // Precondition: customer name mandatory
  await app.ensureSetting('Customer Name = Yes');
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
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done, cursor on next row
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Save without a customer name
  await app.press('F10');
  // Warning shown, bill not saved
  await app.waitText('Please Enter Customer Name');
  // No payment popup: save stopped
  await app.assertNotVisible('xpath=//ngb-modal-window');
  await app.screenshot('TC_SALE_160');
});
