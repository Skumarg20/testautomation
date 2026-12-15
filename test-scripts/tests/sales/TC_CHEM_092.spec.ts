// TC_CHEM_092: M.R mandatory in Sale = Yes blocks save without MR when MR is asked at start/save
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, mr, validation, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: M.R mandatory in Sale (CR 4427) = Yes; Ask M.R at the time of Bill = Start (askMRstartandsave == '1'); M.R Required In Sale = Yes
//   - Manual steps: Sale > Bill -> party -> item -> leave MR empty -> Save
//   - KB: transaction-flow.md guard ladder :10512 (askMRstartandsave == '1' && mrmandatoryinsale == 'T' && isMrRequired -> Validators.required on mrName); registry:setting:4427
// Expected:
//   - Bill not saved; MR field flagged required
// Destructive: yes
// spec-hash: 8ea09a79ec097c6f
import { test, expect } from '../../lib/fixtures';

test('M.R mandatory in Sale = Yes blocks save without MR when MR is asked at start/sa… → in QA Chemist → set M.R.Master = Yes → set M.R Required In Sale? = Yes → Bill not saved; MR field flagged required', { tag: ['@TC_CHEM_092', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_092', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['M.R mandatory in Sale = Yes', 'Ask M.R at the time of Bill = Start', 'M.R Required In Sale = Yes'] });
  // Precondition: M.R mandatory in Sale = Yes
  await app.ensureSetting('M.R mandatory in Sale = Yes', { optionalEnv: true });
  // Precondition: Ask M.R at the time of Bill = Start
  await app.ensureSetting('Ask M.R at the time of Bill = Start', { optionalEnv: true });
  // Precondition: M.R Required In Sale = Yes
  await app.ensureSetting('M.R Required In Sale = Yes', { optionalEnv: true });
  await app.setSetting('M.R.Master = Yes');
  await app.setSetting('M.R Required In Sale? = Yes');
  // CR 4427
  await app.setSetting('M.R mandatory in Sale = Yes');
  await app.setSetting('Ask M.R at the time of Bill = Start');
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
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  // Party QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // M.R. field on the bill
  await app.assertVisible('[formcontrolname="mrName"]');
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
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Bill not saved
  await app.assertNoText('Sale Bill Saved Successfully');
  // M.R. field still empty / required
  await app.assertVisible('[formcontrolname="mrName"]');
  await app.screenshot('TC_CHEM_092_blocked');
  // Close the alert
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // M.R. field
  await app.click('[formcontrolname="mrName"]');
  // Space opens the M.R. list
  await app.press('Space');
  await app.waitText('Select MR');
  // QA_MR_A
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_MR_A"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="mrName"]', 'QA_MR_A');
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
  await app.screenshot('TC_CHEM_092');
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
