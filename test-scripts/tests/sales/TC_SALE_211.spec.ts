// TC_SALE_211: Check Ask Order No. and Order Date if they are working properly or not
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-065 (Sale checklist row 65)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Sale Bill Settings > Advance Setting: Ask Order No. and Order Date = Yes (set in the steps, restored to No)
//   - Party QA_Party_Debtor (credit party)
// Expected:
//   - With Ask Order No. and Order Date = Yes, a credit sale bill asks for bill details on save: Other Detail has Order No. and Order Date fields; the values entered are saved (Bill Details Saved Successfully)
// Destructive: yes
// spec-hash: bdc5277c4df333dc
import { test, expect } from '../../lib/fixtures';

test('Check Ask Order No. and Order Date if they are working properly or not → in QA Automobile → open Sale Bill → save → With Ask Order No. and Order Date = Yes, a credit sale bill asks for…', { tag: ['@TC_SALE_211', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_211', verifiedOn: '2026-11-18', createsData: true });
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
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting');
  await app.sleep(1);
  // Ask Order No. and Order Date = Yes
  await app.select('#askOrderNoOrderDeliveryDate', 'Yes');
  await app.sleep(2);
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(2);
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('P');
  await app.press('a');
  await app.press('r');
  await app.press('t');
  await app.press('y');
  await app.press('_');
  await app.press('D');
  await app.sleep(3);
  // Click QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and contains(.,"QA_Party_Debtor")]', { insideModal: true });
  await app.sleep(1);
  // Pick it
  await app.press('Enter', { note: 'Pick it' });
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Type in the product cell: the item list opens (it may already be open for this party)
  await app.press('Q');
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
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"50.00")]');
  // Tab: go to the bill footer (Additional Details), as in careportal:308443
  await app.press('Tab');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // No payment: credit bill
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Bill Adjustment');
  // New Ref: save the adjustment
  await app.press('F10');
  // Bill details window opens
  await app.waitText('Other Detail');
  await app.clickText('Other Detail', { insideModal: true });
  await app.sleep(2);
  // Order No. field
  await app.assertVisible('#txtorderno');
  // Order Date field
  await app.assertVisible('#txtOrderDate');
  // Order No. QA-ORD-1
  await app.fill('#txtorderno', 'QA-ORD-1', { insideModal: true });
  await app.click('#txtOrderDate', { insideModal: true });
  // Order Date today
  await app.fill('#txtOrderDate', '{today}', { insideModal: true });
  await app.sleep(1);
  await app.assertValue('#txtorderno', 'QA-ORD-1');
  await app.screenshot('TC_SALE_211_8808_order');
  // Save the bill details
  await app.press('F10');
  // Order No. and Date saved
  await app.waitText('Bill Details Saved Successfully');
  await app.screenshot('TC_SALE_211_8808');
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
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting');
  await app.sleep(1);
  // Put Ask Order No. and Order Date back to No
  await app.select('#askOrderNoOrderDeliveryDate', 'No');
  await app.sleep(2);
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(2);
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
});
