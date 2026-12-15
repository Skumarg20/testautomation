// TC_CHEM_068: New patient typed on the sale bill is created in the Patient master
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, patient, masters, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Patient Master = Yes; Customer & Patient Master = Yes (crawl)
//   - Data: patient QA_PAT_NEW, mobile 9000000001 (test number)
//   - Manual steps: Sale > Bill -> Cash -> patient QA_PAT_NEW -> Save; open Master > Other Master > Patient
//   - KB: API POST MedicalPrescription/Savepatientdetails; chemist.md 'Maintain Doctor / Patient masters'
// Expected:
//   - QA_PAT_NEW is listed in the Patient master with the mobile entered
// Destructive: yes
// spec-hash: 672411f9e085093d
import { test, expect } from '../../lib/fixtures';

test('New patient typed on the sale bill is created in the Patient master → in QA Chemist → set Patient Master = Yes → open Sale Bill → QA_PAT_NEW is listed in the Patient master with the mobile entered', { tag: ['@TC_CHEM_068', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_068', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Patient Master = Yes', 'Customer & Patient Master = Yes'] });
  // Precondition: Patient Master = Yes
  await app.ensureSetting('Patient Master = Yes', { optionalEnv: true });
  // Precondition: Customer & Patient Master = Yes
  await app.ensureSetting('Customer & Patient Master = Yes', { optionalEnv: true });
  await app.setSetting('Patient Master = Yes');
  await app.openScreen('sale_bill');
  // Bill Date (closes Set Transaction Preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(2);
  // Cash Account preselected
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_BATCH_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('A');
  await app.press('T');
  await app.press('C');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Pick QA_BATCH_ITEM
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_BATCH_ITEM"]', { insideModal: true, note: 'Pick QA_BATCH_ITEM' });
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
  // Line 1 shows QA_BATCH_ITEM
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_BATCH_ITEM")])[1]');
  // Patient mobile
  await app.click('[formcontrolname="patientMobileNo"]');
  await app.fill('[formcontrolname="patientMobileNo"]', '{{mobile}}', { saveAs: 'mob1' });
  await app.sleep(1);
  // Close a patient list if it opened
  await app.press('Escape', { optional: true });
  // New patient name
  await app.fill('[formcontrolname="PatientName"]', 'QA_PAT_068');
  await app.press('Enter');
  await app.sleep(2);
  // Close a list if it opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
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
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(1.5);
  // New patient is in the Patient master list
  await app.assertText('QA_PAT_068');
  // with its mobile
  await app.assertText('{ctx.mob1}');
  await app.screenshot('TC_CHEM_068');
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
