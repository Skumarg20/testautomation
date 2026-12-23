// TC_MCAU_075: Sale serial window: search box finds a serial / IMEI
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:mobile, trade:computer, sales, search, passed
// Preconditions:
//   - Manual steps: sale serial window -> type part of an IMEI in the search box
//   - Open question: which columns the search covers. Re-check 2026-11-17: design UI_Design_Parameter_window.docx#1.4 shows a 'Search here..' box over columns Serial no., IMEI, Quantity, MRP, Sale Rate, P.Rate, Amount; search scope not stated
//   - KB: system-kb transaction.md part-39 (form control SearchBox in saleSerialNumber)
//   - Data (made once in this company): group QA_Mobile_Grp (Serial No. Wise, titles Item Serial Number + IMEI, Sale Warranty 12), item QA_Item_IMEI (PCS, MRP 12000, P.Rate 9000, S.Rate 10000), purchase QA-IMEI1 from QA_Supplier with 5 units QASN1..QASN5 / IMEI 356119000000011..015
// Expected:
//   - Grid filters to matching serials; clearing the box shows all available serials
// spec-hash: adb1d7d1a45ea6df
import { test, expect } from '../../lib/fixtures';

test('Sale serial window: search box finds a serial / IMEI → in QA Mobile Trade → go to /dashboard → open Sale Bill → Grid filters to matching serials; clearing the box shows all availabl…', { tag: ['@TC_MCAU_075', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_075', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_IMEI');
  // Pick QA_Item_IMEI (serial / IMEI item)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI"]', { insideModal: true, note: 'Pick QA_Item_IMEI (serial / IMEI item)' });
  // Serial window opens at once
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Cursor in the 'Search here..' box of the serial window
  await app.assertVisible('input#SearchBox:focus');
  // QASN1 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN1"]]');
  // QASN3 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN3"]]');
  // Type part of an IMEI (…0013)
  await app.fill('input#SearchBox', '0013', { insideModal: true });
  await app.sleep(1.5);
  // QASN3 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN3"]]');
  // QASN1 is not listed
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN1"]]');
  // QASN5 is not listed
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN5"]]');
  // Row of IMEI 356119000000013
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="356119000000013"]');
  // Search by serial number
  await app.fill('input#SearchBox', 'QASN4', { insideModal: true });
  await app.sleep(1.5);
  // QASN4 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN4"]]');
  // QASN3 is not listed
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN3"]]');
  await app.screenshot('TC_MCAU_075');
  // Clear the box
  await app.fill('input#SearchBox', '', { insideModal: true });
  await app.press('Backspace', { target: 'input#SearchBox' });
  await app.sleep(1.5);
  // QASN1 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN1"]]');
  // QASN3 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN3"]]');
  // QASN5 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN5"]]');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
