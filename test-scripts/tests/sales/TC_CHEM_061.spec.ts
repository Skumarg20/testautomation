// TC_CHEM_061: Chemist cash bill: save without patient name blocked when Patient & Doctor Name = Yes (must)
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, patient, validation, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Sale Bill > Patient & Doctor Name Y-must N-not necessary (CR 4028, key MandatoryPatientandDoctor) = Yes (crawl: Chemist Yes)
//   - Data: party = Cash; a normal (non-narcotic) item
//   - Manual steps: Sale > Bill -> Create -> Cash -> item -> leave Patient empty -> Save
//   - KB: transaction-flow.md guard ladder :10527 (CustomerName == 'T' || isChemist, MandatoryPatientandDoctor == 'T', cash ledger -> Validators.required on PatientName); registry:setting:4028
// Expected:
//   - Bill is not saved; the Patient Name field is flagged as required
// Destructive: yes
// spec-hash: 210e92cee66581a6
import { test, expect } from '../../lib/fixtures';

test('Chemist cash bill: save without patient name blocked when Patient & Doctor Name… → in QA Chemist → open Sale Bill → save → Bill is not saved; the Patient Name field is flagged as required', { tag: ['@TC_CHEM_061', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_061', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['key MandatoryPatientandDoctor) = Yes'] });
  // Precondition: key MandatoryPatientandDoctor) = Yes
  await app.ensureSetting('key MandatoryPatientandDoctor) = Yes', { optionalEnv: true });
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
  // Save without patient
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Bill NOT saved
  await app.assertNoText('Sale Bill Saved Successfully');
  // Patient Name marked required
  await app.assertVisible('[formcontrolname="PatientName"].ng-invalid');
  await app.screenshot('TC_CHEM_061_blocked');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.waitText('CASH Patient');
  await app.clickText('CASH Patient', { insideModal: true });
  // The patient brings its doctor
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms the save
  await app.waitText('Sale Bill Saved Successfully');
  // Print popup appears
  await app.assertText('Select Format');
  await app.screenshot('TC_CHEM_061_saved');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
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
