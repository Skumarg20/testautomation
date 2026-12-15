// TC_CHEM_196: Save a sale bill as a prescription and load it on the next visit
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, prescription, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: patient QA_PAT_A, doctor QA_DOC_A
//   - Manual steps: Sale > Bill -> patient -> items -> save as prescription; new bill -> patient QA_PAT_A -> Load Prescription
//   - KB: onedrive Prescription_v1.0.docx (use cases: Sale bill saved as Prescription, View / Load Prescription, Add/Edit/Delete Prescription, Prescription Reminder)
// Expected:
//   - Prescription is listed in Master > Prescription; Load Prescription fills the bill with the same items
// Destructive: yes
// spec-hash: 7f77bbf631a25ca3
import { test, expect } from '../../lib/fixtures';

test('Save a sale bill as a prescription and load it on the next visit → in QA Chemist → set Prescription Master = Yes → Prescription is listed in Master > Prescription; Load Prescription fi…', { tag: ['@TC_CHEM_196', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_196', createsData: true });
  await app.useCompany('QA Chemist');
  await app.setSetting('Prescription Master = Yes');
  await app.openScreen('sale_bill');
  // Bill Date (closes Set Transaction Preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(2);
  // Cash Account preselected
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.clickText('QA_PAT_A', { insideModal: true });
  await app.sleep(1.5);
  // Doctor Name
  await app.click('[formcontrolname="DoctorName"]');
  // Space opens the Doctor list
  await app.press('Space');
  await app.sleep(2);
  await app.clickText('QA_DOC_A', { insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="DoctorName"]', 'QA_DOC_A');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_OK_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('O');
  await app.press('K');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Pick QA_OK_ITEM
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_OK_ITEM"]', { insideModal: true, note: 'Pick QA_OK_ITEM' });
  await app.sleep(2);
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(1.5);
  // Take the first (FIFO) batch
  await app.press('Enter', { note: 'Take the first (FIFO) batch' });
  await app.sleep(2);
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(1);
  // Line 1 shows QA_OK_ITEM
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_OK_ITEM")])[1]');
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  // Type QA_OK_ITEM2
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('O');
  await app.press('K');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.press('2');
  await app.sleep(3);
  // Pick QA_OK_ITEM2
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_OK_ITEM2"]', { insideModal: true, note: 'Pick QA_OK_ITEM2' });
  await app.sleep(2);
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(1.5);
  // Take the first (FIFO) batch
  await app.press('Enter', { note: 'Take the first (FIFO) batch' });
  await app.sleep(2);
  // Quantity 2
  await app.fill('#txt-unitToEnteredValue-1', '2');
  await app.press('Enter');
  await app.sleep(1);
  // Line 2 shows QA_OK_ITEM2
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_OK_ITEM2")])[1]');
  // Save as Prescription
  await app.press('F7');
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.waitText('Prescription Record Saved Successfully');
  // Save (first F10 may stop on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms the save
  await app.waitText('Sale Bill Saved Successfully');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
  await app.openScreen('sale_bill');
  // Bill Date (closes Set Transaction Preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(2);
  // Cash Account preselected
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.clickText('QA_PAT_A', { insideModal: true });
  await app.sleep(1.5);
  // Load Prescription
  await app.press('F8');
  await app.sleep(2);
  // Pick the prescription
  await app.clickText('QA_PAT_A', { optional: true, insideModal: true, note: 'Pick the prescription' });
  await app.press('Enter', { optional: true });
  await app.sleep(2);
  // Loaded QA_OK_ITEM
  await app.assertVisible('xpath=(//div[@col-id="itemLinkID" and contains(.,"QA_OK_ITEM")])[1]');
  // Loaded QA_OK_ITEM2
  await app.assertVisible('xpath=(//div[@col-id="itemLinkID" and contains(.,"QA_OK_ITEM2")])[1]');
  await app.screenshot('TC_CHEM_196');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
