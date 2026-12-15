// TC_CHEM_209: Regression MB-33130: Schedule H item bill cannot be saved without patient and doctor
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, schedule-h, patient, doctor, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Narco/Sch-H Item Billing Required? = Yes; Patient & Doctor Name Must = Yes
//   - Data: party ledger A (not cash) without a DL number, party ledger B with a DL number, and a Schedule H / narcotic item
//   - KB: support:MB-33130 ('select the Schedule H item ... patient and doctor details must, but some bills save without them'); careportal:296931 ('Patient & Doctor Name Must' = Yes asks doctor and patient before selecting the item); jira:MBC-4562 (Pass/Done: Patient Name and Doctor Name mandatory only if narcotic items are present and the selected party ledger has no DL number); jira:MBC-13030 (fixed: bill saved without patient/doctor in both ask-at-start and ask-at-save)
//   - Answered from KB: jira:MBC-4562 - on a party bill the patient / doctor are mandatory only when the party has no DL number; with a DL number they are not mandatory
// Expected:
//   - Party A (no DL number): save without patient / doctor is refused
//   - Party B (DL number present): the bill saves without patient / doctor
// Destructive: yes
// spec-hash: ec9df2e3988a8eea
import { test, expect } from '../../lib/fixtures';

test('Regression MB-33130: Schedule H item bill cannot be saved without patient and d… → in QA Chemist → Party A (no DL number): save without patient / doctor is refused', { tag: ['@TC_CHEM_209', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_209', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Narco/Sch-H Item Billing Required? = Yes', 'Patient & Doctor Name Must = Yes'] });
  // Precondition: Narco/Sch-H Item Billing Required? = Yes
  await app.ensureSetting('Narco/Sch-H Item Billing Required? = Yes', { optionalEnv: true });
  // Precondition: Patient & Doctor Name Must = Yes
  await app.ensureSetting('Patient & Doctor Name Must = Yes', { optionalEnv: true });
  await app.setSetting('Narco/Sch-H Item Billing Required? = Yes');
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_PARTY_NODL', { insideModal: true });
  await app.sleep(2);
  // Party QA_PARTY_NODL
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_PARTY_NODL"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_PARTY_NODL');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_SCHH_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('S');
  await app.press('C');
  await app.press('H');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Pick QA_SCHH_ITEM
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_SCHH_ITEM"]', { insideModal: true, note: 'Pick QA_SCHH_ITEM' });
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
  // Line 1 shows QA_SCHH_ITEM
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_SCHH_ITEM")])[1]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Bill not saved
  await app.assertNoText('Sale Bill Saved Successfully');
  await app.screenshot('TC_CHEM_209_nodl');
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
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_PARTY_DL', { insideModal: true });
  await app.sleep(2);
  // Party QA_PARTY_DL
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_PARTY_DL"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_PARTY_DL');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type QA_SCHH_ITEM
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('S');
  await app.press('C');
  await app.press('H');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  // Pick QA_SCHH_ITEM
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_SCHH_ITEM"]', { insideModal: true, note: 'Pick QA_SCHH_ITEM' });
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
  // Line 1 shows QA_SCHH_ITEM
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_SCHH_ITEM")])[1]');
  // Save (first F10 may stop on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { optional: true, insideModal: true });
  // App confirms the save
  await app.waitText('Sale Bill Saved Successfully');
  await app.screenshot('TC_CHEM_209_dl');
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
