// TC_CHEM_210: Patient & Doctor Name Must = Yes asks doctor and patient before the first item
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, patient, doctor, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Sale Bill > Settings icon > 'Patient & Doctor Name Must' = Yes -> Esc
//   - Manual steps: Sale > Bill -> Cash -> move to the item cell
//   - KB: careportal:296931 ('the software will ask doctor & patient name before selecting the item'; No allows billing without them)
// Expected:
//   - Patient and doctor are asked before an item can be selected
// Destructive: yes
// spec-hash: 9c0cf207b49d50d3
import { test, expect } from '../../lib/fixtures';

test('Patient & Doctor Name Must = Yes asks doctor and patient before the first item → in QA Chemist → Patient and doctor are asked before an item can be selected', { tag: ['@TC_CHEM_210', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_210', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Patient & Doctor Name Must = Yes'] });
  // Precondition: Patient & Doctor Name Must = Yes
  await app.ensureSetting('Patient & Doctor Name Must = Yes', { optionalEnv: true });
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  await app.setSetting('Ask patient start and save ? = Start');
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
  await app.click('[formcontrolname="ledgerName"]');
  // Leave Cash Account
  await app.press('Enter');
  await app.sleep(2);
  // Patient is asked before the item
  await app.assertVisible('[formcontrolname*="atient"]:focus');
  // Item selection not reached yet
  await app.assertNotVisible('xpath=//*[normalize-space()="Select Item"]');
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  // Patient list loaded
  await app.waitText('CASH Patient');
  await app.clickText('CASH Patient', { insideModal: true });
  // Doctor filled
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  // Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan barcode 21110003 (QA_BATCH item, batch QAB3)
  await app.fill('#txt-tmp_barcode-0', '21110003', { note: 'Scan barcode 21110003 (QA_BATCH item, batch QAB3)' });
  await app.press('Enter');
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Item row added (batch QAB3)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]', { note: 'Item row added (batch QAB3)' });
  // Leave the line (closes the Last Deal panel)
  await app.press('Enter');
  await app.sleep(1);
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
  // Setting back to No
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = No');
  await app.setSetting('Ask patient start and save ? = Save');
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
  // Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan barcode 21110003 (QA_BATCH item, batch QAB3)
  await app.fill('#txt-tmp_barcode-0', '21110003', { note: 'Scan barcode 21110003 (QA_BATCH item, batch QAB3)' });
  await app.press('Enter');
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Item row added (batch QAB3)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]', { note: 'Item row added (batch QAB3)' });
  // Leave the line (closes the Last Deal panel)
  await app.press('Enter');
  await app.sleep(1);
  // With No: item added without patient / doctor
  await app.assertValue('[formcontrolname="PatientName"]', '');
  await app.screenshot('TC_CHEM_210');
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
