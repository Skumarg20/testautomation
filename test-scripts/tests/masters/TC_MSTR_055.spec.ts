// TC_MSTR_055: Prohibited = Yes on a group, then pick one of its ledgers in a bill
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-12 (KB careportal_enriched_v5.csv#205e3e22)
//   - Group: Account group
// Expected:
//   - Alert "Ledger Prohibited From Account Group"; setting Prohibited = No resolves it
// Destructive: yes
// spec-hash: 15c4c5668a1b79de
import { test, expect } from '../../lib/fixtures';

test('Prohibited = Yes on a group, then pick one of its ledgers in a bill → in QA Billing General → open Group → save → Alert "Ledger Prohibited From Account Group"; setting Prohibited = No…', { tag: ['@TC_MSTR_055', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_055', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name
  await app.fill('#name', 'QA_GrpP055_{now}');
  // Under Group
  await app.click('#drpUnderGroup');
  await app.press('I');
  await app.press('n');
  await app.press('d');
  await app.press('i');
  await app.press('r');
  await app.sleep(2.5);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(1.5);
  await app.assertValue('#drpUnderGroup', 'Indirect Expenses');
  // Save (F10)
  await app.press('F10');
  await app.sleep(2);
  await app.waitText('Record Saved Successfully');
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Create ledger
  await app.press('F2');
  await app.waitText('GST Verification');
  await app.sleep(3);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_ExpP055_{now}');
  await app.click('#drpAccountGroup');
  await app.press('Control+A');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('G');
  await app.press('r');
  await app.press('p');
  await app.press('P');
  await app.press('0');
  await app.press('5');
  await app.press('5');
  await app.sleep(2.5);
  // QA_GrpP055_{now}
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_GrpP055_{now}"]');
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'QA_GrpP055_{now}');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_GrpP055_{now}');
  await app.sleep(3);
  // Select the group row
  await app.click('xpath=(//*[normalize-space()="QA_GrpP055_{now}"])[1]', { note: 'Select the group row' });
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Account Group');
  await app.sleep(2);
  await app.assertValue('#name', 'QA_GrpP055_{now}');
  // Prohibited = Yes
  await app.select('xpath=//label[contains(normalize-space(),"Prohibited")]/following::select[1]', 'Yes');
  // Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Space opens Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space opens Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Space opens the item list
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Space opens the item list' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(2);
  // MRP/batch window (only when shown)
  await app.waitText('Closing Qty.', { optional: true, timeoutMs: 3000, note: 'MRP/batch window (only when shown)' });
  // Take the first MRP/batch line (if the window is shown)
  await app.press('Enter', { optional: true, note: 'Take the first MRP/batch line (if the window is shown)' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.press('1', { target: '#txt-unitToEnteredValue-0', optional: true });
  // Qty 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.sleep(1);
  // Additional ledger row (Ledger Name)
  await app.click('xpath=(//label[contains(normalize-space(),"Ledger Name")]/following::input[1])[last()]');
  await app.sleep(1);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('E');
  await app.press('x');
  await app.press('p');
  await app.press('P');
  await app.press('0');
  await app.press('5');
  await app.press('5');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//*[contains(normalize-space(text()),"QA_ExpP055")]', { optional: true, insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Prohibited group: ledger refused
  await app.waitText('Ledger Prohibited From Account Group');
  await app.screenshot('TC_MSTR_055_yes');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_GrpP055_{now}');
  await app.sleep(3);
  // Select the group row
  await app.click('xpath=(//*[normalize-space()="QA_GrpP055_{now}"])[1]', { note: 'Select the group row' });
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Account Group');
  await app.sleep(2);
  await app.assertValue('#name', 'QA_GrpP055_{now}');
  // Prohibited = No
  await app.select('xpath=//label[contains(normalize-space(),"Prohibited")]/following::select[1]', 'No');
  // Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Space opens Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space opens Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Space opens the item list
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Space opens the item list' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(2);
  // MRP/batch window (only when shown)
  await app.waitText('Closing Qty.', { optional: true, timeoutMs: 3000, note: 'MRP/batch window (only when shown)' });
  // Take the first MRP/batch line (if the window is shown)
  await app.press('Enter', { optional: true, note: 'Take the first MRP/batch line (if the window is shown)' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.press('1', { target: '#txt-unitToEnteredValue-0', optional: true });
  // Qty 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.sleep(1);
  // Additional ledger row (Ledger Name)
  await app.click('xpath=(//label[contains(normalize-space(),"Ledger Name")]/following::input[1])[last()]');
  await app.sleep(1);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('E');
  await app.press('x');
  await app.press('p');
  await app.press('P');
  await app.press('0');
  await app.press('5');
  await app.press('5');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//*[contains(normalize-space(text()),"QA_ExpP055")]', { optional: true, insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Accepted with no alert
  await app.assertNoText('Ledger Prohibited From Account Group');
  await app.screenshot('TC_MSTR_055_no');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
