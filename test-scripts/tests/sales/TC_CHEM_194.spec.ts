// TC_CHEM_194: Retail pharmacy sale bill keyboard flow: Spacebar patient / doctor lists, F2 create, F10 save, Mode of Payment
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, patient, doctor, keyboard, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Mode of Payment required in Sale = Yes (Chemist crawl)
//   - Manual steps: Sale > Bill -> F2 -> Cash Account (default) -> Patient Mob./ID: Spacebar -> pick patient -> Enter -> Doctor Mob./ID: Spacebar -> pick doctor -> Product: Enter -> item -> Item Batch -> qty -> F10 -> Mode of Payment: received amount -> Save
//   - KB: careportal:309562 (Create Sale Bill in Retail Pharmacy setup); careportal:308944
// Expected:
//   - Cash Account is preselected; Spacebar opens patient and doctor lists; F2 in those lists creates a new one; F10 opens Mode of Payment; bill saved
// Destructive: yes
// spec-hash: d649569f2da56674
import { test, expect } from '../../lib/fixtures';

test('Retail pharmacy sale bill keyboard flow: Spacebar patient / doctor lists, F2 cr… → in QA Chemist → Cash Account is preselected; Spacebar opens patient and doctor lists…', { tag: ['@TC_CHEM_194', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_194', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  await app.setSetting('Mode of Payment Required = Yes');
  await app.openScreen('sale_bill');
  // Bill Date (closes Set Transaction Preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(2);
  // Cash Account preselected
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Patient Mob./ID
  await app.click('[formcontrolname="patientMobileNo"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  // Create patient
  await app.press('F2');
  await app.sleep(2);
  // Create form opens
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]');
  // Back to the list
  await app.press('Escape');
  await app.sleep(1.5);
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
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  await app.waitText('Mode Of Payment');
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Sale Bill Saved Successfully');
  await app.assertText('Select Format');
  await app.screenshot('TC_CHEM_194');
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
