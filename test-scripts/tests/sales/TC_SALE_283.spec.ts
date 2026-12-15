// TC_SALE_283: Delete bill with payment
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-115 (Ajay row 115)
//   - Group: Payment (MOP)
//   - Manual steps: Create paid bill → delete
//   - Needs: any trade
// Expected:
//   - Payment/ledger and bill deletion should behave correctly
// Destructive: yes
// spec-hash: e951c77231af3864
import { test, expect } from '../../lib/fixtures';

test('Delete bill with payment → in QA Grocery → pick QA_Item_GST12 → pick QA_Cust283 → save → Payment/ledger and bill deletion should behave correctly', { tag: ['@TC_SALE_283', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_283', verifiedOn: '2026-11-19', createsData: true });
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
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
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
  await app.fill('[formcontrolname="PatientName"]', 'QA_Cust283');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  // Payment popup, cash 120
  await app.waitText('Mode Of Payment');
  // Save payment (Cash)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Save toast
  await app.waitText('Sale Bill Saved Successfully');
  // Print popup after save
  await app.waitText('Select Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Leave the new empty bill
  await app.press('Escape');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // Sale bill list
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Saved bill is in the list
  await app.assertVisible('xpath=//div[@col-id][contains(.,"QA_Cust283")]');
  // Bill is Paid (cash taken in Mode Of Payment)
  await app.assertVisible('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust283")]]//div[@col-id][contains(.,"Paid")]');
  // Three-dot menu
  await app.click('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust283")]]//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Delete
  await app.click('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust283")]]//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
  await app.sleep(2);
  // Confirmation with the bill number
  await app.waitText('Do you want to delete this');
  await app.screenshot('TC_SALE_283_confirm');
  // Yes, delete
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // Back in the list
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Paid bill QA_Cust283 is gone from the list
  await app.assertNotVisible('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust283")]]');
  await app.screenshot('TC_SALE_283_deleted');
});
