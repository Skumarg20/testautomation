// TC_CHEM_181: Chemist sale bill: prescription save / load function keys
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, prescription, keyboard, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: cash bill with patient QA_PAT_A and two items
//   - Manual steps: in the grid press F7 (Save As Prescription), then on a new bill press F8 (load prescription)
//   - KB: aggrid/keyboard-navigation.md section 3 (F3 / F5 / F7 / F8 / F9 / F10: batch master, EditBill, 'chemist prescription save/load', save-and-print / save); onedrive Prescription_v1.0.docx#1.3 (Fig 1.0 Sale Bill: F7 Save As Prescription, F8 loads a saved prescription back into a bill); careportal:299535 (Save as Prescription -> Prescription window -> select items -> Save); jira:MBC-16672, MBC-16720
//   - Answered from KB: Prescription_v1.0.docx#1.3 - F7 = Save As Prescription, F8 = load a saved prescription into the bill
// Expected:
//   - F7 opens the Prescription window; after selecting both items and Save, the items are stored as a prescription for QA_PAT_A
//   - F8 on a new bill loads the saved prescription and fills the bill with its items
// Destructive: yes
// spec-hash: ffc4895de3a0b494
import { test, expect } from '../../lib/fixtures';

test('Chemist sale bill: prescription save / load function keys → in QA Chemist → set Prescription Master = Yes → open Sale Bill → F7 opens the Prescription window; after selecting both items and Save…', { tag: ['@TC_CHEM_181', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_181', createsData: true });
  await app.useCompany('QA Chemist');
  await app.setSetting('Prescription Master = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.waitText('CASH Patient');
  await app.clickText('CASH Patient', { insideModal: true });
  // The patient brings its doctor
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan barcode 21110003 (stock batch item)
  await app.fill('#txt-tmp_barcode-0', '21110003', { note: 'Scan barcode 21110003 (stock batch item)' });
  await app.press('Enter');
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Line 1 has the batch
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]', { note: 'Line 1 has the batch' });
  // Leave the line
  await app.press('Enter');
  await app.sleep(1);
  // Empty Barcode cell of line 2 opens Select Item
  await app.press('Enter', { note: 'Empty Barcode cell of line 2 opens Select Item' });
  await app.waitText('Select Item');
  await app.waitText('QA_Item_GST5');
  await app.clickText('QA_Item_GST5', { insideModal: true });
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(2);
  await app.fill('#txt-unitToEnteredValue-1', '1');
  await app.press('Enter');
  // Focus in the grid
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Save As Prescription
  await app.press('F7');
  await app.waitText('Prescription');
  // Window lists the grid items
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(text()),"QA_Item_GST5")]');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.waitText('Prescription Record Saved Successfully');
  await app.screenshot('TC_CHEM_181_saved');
  await app.sleep(2);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.waitText('CASH Patient');
  await app.clickText('CASH Patient', { insideModal: true });
  // The patient brings its doctor
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Load Prescription
  await app.press('F8');
  await app.sleep(2);
  await app.waitText('CASH Patient');
  // Choose the prescription
  await app.press('Enter', { note: 'Choose the prescription' });
  await app.sleep(3);
  // Grid filled from the prescription
  await app.assertVisible('xpath=//div[@role="row"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  await app.screenshot('TC_CHEM_181_loaded');
  await app.cleanup(async () => {
    // Close any popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close an open bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
