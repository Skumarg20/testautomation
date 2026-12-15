// TC_SALE_167: Save bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-030 (Ajay row 30)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: create a bill-> save
//   - Needs: any trade
//   - Customer Name = Yes and Mode of Payment required = Yes in QA Grocery: steps type a customer name and save the payment popup
//   - Steps pick the item by its place in the item list (ArrowDown)
// Expected:
//   - toaster to save should appear, bill should be visible in list
// Destructive: yes
// spec-hash: 4d12d09aa8d7b08d
import { test, expect } from '../../lib/fixtures';

test('Save bill → in QA Grocery → pick QA_Item_GST12 → pick QA_Cust167 → save → toaster to save should appear, bill should be visible in list', { tag: ['@TC_SALE_167', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_167', verifiedOn: '2026-11-19', createsData: true });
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
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Customer Name (mandatory in QA Grocery)
  await app.fill('[formcontrolname="PatientName"]', 'QA_Cust167');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  // Payment popup, cash 120
  await app.waitText('Mode Of Payment');
  // Save payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Save toast
  await app.waitText('Sale Bill Saved Successfully');
  await app.screenshot('TC_SALE_167_toast');
  // Print popup after save
  await app.waitText('Select Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Leave the new empty bill
  await app.press('Escape');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // Sale bill list (shortcut; open_screen sale_list false-passes on the dashboard)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Saved bill is in the list
  await app.assertVisible('xpath=//div[@col-id][contains(.,"QA_Cust167")]');
  await app.screenshot('TC_SALE_167');
});
