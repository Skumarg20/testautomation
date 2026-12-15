// TC_CHEM_126: Narcotic item on a chemist cash bill: patient and doctor captured on save
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, narcotic, patient, doctor, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Narco/Sch-H Item Billing Required? = Yes; Patient & Doctor Name = Yes
//   - Data: QA_NARCO_ITEM with stock
//   - Manual steps: Sale > Bill -> Cash -> QA_NARCO_ITEM qty 1 -> Save
//   - KB: transaction-flow.md guard ladder (:10511 narcoticitemfind(); :10521 'narcotic items present -> CLEAR PatientName / DoctorName validators'; :10527 re-adds PatientName required for chemist cash bills)
//   - Open question: what narcoticitemfind() shows (separate narcotic patient/doctor window?) and why the validators are cleared first. Re-check 2026-11-17: jira:MBC-4562 (Pass) - Patient and Doctor Name are mandatory only when narcotic items are present and the party has no DL number (a cash bill has none); jira:MBC-13030 (fixed) - bill saved without patient/doctor in ask-at-start/save; careportal:296933 (Narcotic Report). The narcoticitemfind() UI is still not described
// Expected:
//   - Bill cannot be saved without the patient; patient and doctor saved on the bill appear in the Narcotic Report
// Destructive: yes
// spec-hash: 08c6cc166c482d9b
import { test, expect } from '../../lib/fixtures';

test('Narcotic item on a chemist cash bill: patient and doctor captured on save → in QA Chemist → Bill cannot be saved without the patient; patient and doctor saved on…', { tag: ['@TC_CHEM_126', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_126', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Narco/Sch-H Item Billing Required? = Yes', 'Patient & Doctor Name = Yes'] });
  // Precondition: Narco/Sch-H Item Billing Required? = Yes
  await app.ensureSetting('Narco/Sch-H Item Billing Required? = Yes', { optionalEnv: true });
  // Precondition: Patient & Doctor Name = Yes
  await app.ensureSetting('Patient & Doctor Name = Yes', { optionalEnv: true });
  await app.setSetting('Narco/Sch-H Item Billing Required? = Yes');
  // CR 4028
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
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
  // Type QA_NARCO_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('N');
  await app.press('A');
  await app.press('R');
  await app.press('C');
  await app.press('O');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Pick QA_NARCO_ITEM
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_NARCO_ITEM"]', { insideModal: true, note: 'Pick QA_NARCO_ITEM' });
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
  // Line 1 shows QA_NARCO_ITEM
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_NARCO_ITEM")])[1]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Bill not saved
  await app.assertNoText('Sale Bill Saved Successfully');
  await app.screenshot('TC_CHEM_126_blocked');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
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
  await app.screenshot('TC_CHEM_126');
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
