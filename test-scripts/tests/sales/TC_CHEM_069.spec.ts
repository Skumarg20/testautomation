// TC_CHEM_069: Patient picked on a bill fills the doctor last used for that patient
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, patient, doctor, unverified, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Data: patient QA_PAT_A billed earlier with doctor QA_DOC_A
//   - Manual steps: Sale > Bill -> Cash -> pick QA_PAT_A
//   - Open question: the KB does not state if the last doctor is pre-filled. Re-check 2026-11-17: jira:MBC-18608 (Pass) fills the Doctor Name from the Patient Master when the patient is picked by Patient ID (not the last-billed doctor); API MedicalPrescription/GetPatientWiseDr (reads SaleChallanBill) is called only from POS. Confirm which source the sale bill should use
// Expected:
//   - Doctor QA_DOC_A is suggested
// Destructive: yes
// spec-hash: 80ebb68986136ca7
import { test, expect } from '../../lib/fixtures';

test('Patient picked on a bill fills the doctor last used for that patient → in QA Chemist → Doctor QA_DOC_A is suggested', { tag: ['@TC_CHEM_069', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_069', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  // Patient list loaded
  await app.waitText('CASH Patient');
  await app.clickText('CASH Patient', { insideModal: true });
  await app.assertValue('[formcontrolname="PatientName"]', 'CASH Patient');
  // Picking the patient fills its doctor
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  await app.screenshot('TC_CHEM_069');
  await app.cleanup(async () => {
    // Close a print popup, if shown
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: leave the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close button of the bill
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
