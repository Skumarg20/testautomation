// TC_CSAL_155: Bill Details - e-way number and transport details saved with 'Bill Details Saved Successfully'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, transport, passed
// Preconditions:
//   - Data: Transport master QA_Transporter
//   - Manual steps: open bill -> Bill Details -> Eway Detail (number/date typed, not generated) and Transport Detail -> Spacebar transporter -> Save
//   - KB: careportal:308591, careportal:308022, careportal:297028
//   - Settings: Transport Required = Yes during the steps (put back to No)
// Expected:
//   - 'Bill Details Saved Successfully'; transporter GSTIN/mode/vehicle filled from master
// Destructive: yes
// spec-hash: 9fe7ffec2bb33c39
import { test, expect } from '../../lib/fixtures';

test('Bill Details - e-way number and transport details saved with \'Bill Details Save… → in QA GST Grocery → \'Bill Details Saved Successfully\'; transporter GSTIN/mode/vehicle fil…', { tag: ['@TC_CSAL_155', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_155', verifiedOn: '2026-11-19', createsData: true });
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
  await app.screenshot('TC_CSAL_155');
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
