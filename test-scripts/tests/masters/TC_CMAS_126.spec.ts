// TC_CMAS_126: Delete a transporter checks e-way bills first
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, negative, passed
// Preconditions:
//   - Data: transporter used on a bill with e-way details (no real e-way filing)
//   - KB: simple-masters-b.md#14 (delete pre-check GET BillSales/CheckEWayBillExistOrNot); BillSales/CheckEWayBillExistOrNot (BillSalesController.cs:1362-1382) (re-checked)
//   - Open question: re-checked KB - only the action-icon delete calls ewayBillExist; Del key and toolbar Delete skip it (simple-masters-b.md#14). Message text still unknown.
//   - Settings: Transport Required = Yes during the steps (put back to No)
// Expected:
//   - Deletion refused while an e-way bill uses it; an unused QA_ transporter deletes
// Destructive: yes
// spec-hash: fca0637a8a2018cc
import { test, expect } from '../../lib/fixtures';

test('Delete a transporter checks e-way bills first → in QA GST Grocery → set Transport Required #1 = Yes → save → Deletion refused while an e-way bill uses it; an unused QA_ transport…', { tag: ['@TC_CMAS_126', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_126', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Grocery', { preconds: ['Transport Required = Yes during the steps'] });
  // Precondition: Transport Required = Yes during the steps
  await app.ensureSetting('Transport Required = Yes during the steps', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transport Required = Yes (No in this company; put back at the end)
  await app.setSetting('Transport Required #1 = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.click('xpath=//div[contains(@class,"searchType")]/input');
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Transport', { insideModal: true });
  await app.sleep(2);
  // Master / Other Master / Transport
  await app.click('xpath=//ngb-modal-window//p[normalize-space()="Master / Other Master / Transport"]', { insideModal: true });
  await app.waitText('Transport List');
  await app.sleep(3);
  // Create transport
  await app.press('F2');
  await app.waitText('Create Transport');
  await app.sleep(1);
  // Name
  await app.fill('#txtTransportName', 'QA_Trans_{now}', { insideModal: true });
  // More Options
  await app.click('#ddlMore', { insideModal: true });
  await app.sleep(1);
  // State
  await app.click('#ddlstate', { insideModal: true });
  await app.press('U');
  await app.press('t');
  await app.press('t');
  await app.press('a');
  await app.press('r');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.assertValue('#ddlstate', 'Uttar Pradesh');
  // Mode Road
  await app.select('#ddlTranspostMode', 'Road', { insideModal: true });
  // Vehicle No. UP32QA1234
  await app.fill('#VehicleNo', 'UP32QA1234', { insideModal: true });
  // F10 Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Registered
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill 120.00 (M.R.P 120 inclusive)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 120.00"]');
  // Tab to the footer (careportal:297028)
  await app.press('Tab');
  await app.sleep(1.5);
  // Save (F10): Bill Discount
  await app.press('F10');
  await app.sleep(2);
  // F10: Additional ledgers
  await app.press('F10');
  await app.sleep(2);
  // F10: Mode Of Payment
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment window
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  // SAVE (credit bill)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  // Save the bill adjustment (New Ref)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Bill Details window: E-Way Detail / Transport Detail / Bill To Ship To / Other Detail
  await app.waitText('Bill To Ship To');
  await app.clickText('Transport Detail', { insideModal: true, exact: true });
  await app.sleep(1);
  // Transporter field
  await app.click('#Transporter', { insideModal: true });
  // Spacebar: transporter list
  await app.press('Space');
  await app.sleep(2);
  // Pick the new transporter
  await app.click('xpath=//ngb-modal-window//ngb-highlight[normalize-space()="QA_Trans_{now}"]', { insideModal: true, note: 'Pick the new transporter' });
  await app.sleep(2);
  await app.assertValue('#Transporter', 'QA_Trans_{now}');
  // Vehicle No. filled from the master
  await app.assertValue('#txtVehicleNo', 'UP32QA1234');
  // Mode filled from the master (Road)
  await app.assertValue('#ddlTransporterMode', 'Road');
  await app.clickText('E-Way Detail', { insideModal: true, exact: true });
  await app.sleep(1);
  // E-Way Bill No. typed (not generated)
  await app.fill('#txtewayBillNo', '9100{now}', { insideModal: true });
  // E-Way Bill Date
  await app.fill('input#txtewayBillDate', '{today}', { insideModal: true });
  await app.assertValue('#txtewayBillNo', '9100{now}');
  // Save the bill details
  await app.press('F10');
  await app.waitText('Bill Details Saved Successfully');
  // Bill saved: Print window
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(2);
  // Close the new bill's party list
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.click('xpath=//div[contains(@class,"searchType")]/input');
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Transport', { insideModal: true });
  await app.sleep(2);
  // Master / Other Master / Transport
  await app.click('xpath=//ngb-modal-window//p[normalize-space()="Master / Other Master / Transport"]', { insideModal: true });
  await app.waitText('Transport List');
  await app.sleep(3);
  // Row of the transporter used on the bill
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_{now}"]]');
  await app.sleep(1);
  // Delete icon (action column): checks e-way bills first
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.sleep(3);
  // No delete confirmation: deletion refused
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(.,"Are you sure you want to delete")]');
  // Used transporter is still listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_{now}"]]');
  await app.screenshot('TC_CMAS_126_refused');
  // Create transport
  await app.press('F2');
  await app.waitText('Create Transport');
  await app.sleep(1);
  // Name
  await app.fill('#txtTransportName', 'QA_TransU_{now}', { insideModal: true });
  // More Options
  await app.click('#ddlMore', { insideModal: true });
  await app.sleep(1);
  // State
  await app.click('#ddlstate', { insideModal: true });
  await app.press('U');
  await app.press('t');
  await app.press('t');
  await app.press('a');
  await app.press('r');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.assertValue('#ddlstate', 'Uttar Pradesh');
  // Mode Road
  await app.select('#ddlTranspostMode', 'Road', { insideModal: true });
  // Vehicle No. UP32QA1234
  await app.fill('#VehicleNo', 'UP32QA1234', { insideModal: true });
  // F10 Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Row of the unused transporter
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_TransU_{now}"]]');
  await app.sleep(1);
  // Delete icon
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_TransU_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  // Unused one: delete is offered
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Unused transporter deleted
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_TransU_{now}"]]');
  // Used one still there
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_{now}"]]');
  await app.screenshot('TC_CMAS_126');
  await app.cleanup(async () => {
    // Esc Close an open bill (if any)
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put Transport Required back to No
    await app.setSetting('Transport Required #1 = No');
  });
});
