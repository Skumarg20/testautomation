// TC_SALE_213: Pick MR from(Loop/Master/Direct )verify all these settings
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-068 (Sale checklist row 68)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Settings: M.R.Master = Yes (Control Room; the steps set it and put it back to No). MR required? = Yes and Pick MR From = Direct / Master / Loop are set in the Sale Bill Settings panel (Advance Setting, #txtisMR / #mrFrom); the steps put them back to No / Loop.
//   - Data: MR ledger QA_MR_1; the steps set M.R. = QA_MR_1 on party QA_Pg_20 (Ledger > Modify > Others > M.R.)
// Destructive: yes
// spec-hash: 1559ebeb7ee59daa
import { test, expect } from '../../lib/fixtures';

test('Pick MR from(Loop/Master/Direct )verify all these settings → in QA Billing General → set M.R.Master = Yes → pick QA_Pg_20 → pick QA_MR_1 → set M.R.Master = No', { tag: ['@TC_SALE_213', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_213', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['M.R.Master = Yes'] });
  // Precondition: M.R.Master = Yes
  await app.ensureSetting('M.R.Master = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // MR master on (the bill shows the MR field)
  await app.setSetting('M.R.Master = Yes');
  await app.sleep(8);
  await app.waitText('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder*=\'Search\']', 'QA_Pg_20');
  await app.sleep(3);
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="QA_Pg_20"]');
  // Modify the party
  await app.press('F3');
  await app.waitText('Modify Party');
  await app.sleep(5);
  await app.assertValue('#txtlegername', 'QA_Pg_20');
  // Station (re-pick, it can load empty)
  await app.click('#ddlstation', { note: 'Station (re-pick, it can load empty)' });
  await app.press('Control+A', { target: '#ddlstation' });
  await app.fill('#ddlstation', 'Others');
  await app.sleep(2.5);
  await app.click('xpath=//*[@role="option"][normalize-space()="Others"]');
  await app.sleep(1);
  // Station = Others
  await app.assertValue('#ddlstation', 'Others');
  // Others tab
  await app.clickText('Others');
  await app.sleep(2);
  // M.R. + Add Details
  await app.click('#btnMr');
  await app.waitText('MRmaster');
  await app.press('Control+A', { target: '#drpMrAutocomplete' });
  await app.fill('#drpMrAutocomplete', 'QA_MR_1', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//*[@role="option"][normalize-space()="QA_MR_1"]', { insideModal: true });
  await app.sleep(1);
  // Update the MR popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Update")]', { insideModal: true });
  await app.sleep(2);
  // Update the party (M.R. = QA_MR_1)
  await app.click('xpath=//button[contains(normalize-space(),"Update") and contains(normalize-space(),"F10")]');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(5);
  await app.sleep(15);
  // The app reloads after the ledger update; make sure the QA company is open
  await app.useCompany('QA Billing General');
  // Back on the dashboard of the QA company
  await app.waitText('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale bill Settings icon
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting');
  await app.sleep(2);
  await app.sleep(1);
  // MR required? = Yes
  await app.select('#txtisMR', 'Yes');
  await app.sleep(2);
  // Pick MR From = Direct
  await app.select('#mrFrom', 'Direct', { note: 'Pick MR From = Direct' });
  // Apply the settings
  await app.press('Escape');
  await app.sleep(10);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Fresh bill with Pick MR From = Direct
  await app.press('Alt+n', { note: 'Fresh bill with Pick MR From = Direct' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Direct: MR starts empty for Cash Account
  await app.assertValue('[formcontrolname="mrName"]', '');
  // The MR field can be typed/picked
  await app.assertEnabled('[formcontrolname="mrName"]');
  // Open Select MR
  await app.press('Space', { target: '[formcontrolname="mrName"]', note: 'Open Select MR' });
  await app.waitText('Select MR');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_MR_1"]', { insideModal: true });
  await app.sleep(2);
  // MR picked directly on the bill
  await app.assertValue('[formcontrolname="mrName"]', 'QA_MR_1');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale bill Settings icon
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting');
  await app.sleep(2);
  await app.sleep(1);
  // MR required? = Yes
  await app.select('#txtisMR', 'Yes');
  await app.sleep(2);
  // Pick MR From = Master
  await app.select('#mrFrom', 'Master', { note: 'Pick MR From = Master' });
  // Apply the settings
  await app.press('Escape');
  await app.sleep(10);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Fresh bill with Pick MR From = Master
  await app.press('Alt+n', { note: 'Fresh bill with Pick MR From = Master' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Master: Cash Account has no MR
  await app.assertValue('[formcontrolname="mrName"]', '');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_20', { insideModal: true });
  await app.sleep(2.5);
  // Party whose ledger has M.R. = QA_MR_1
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_20"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_20');
  // Master: MR comes from the party ledger
  await app.assertValue('[formcontrolname="mrName"]', 'QA_MR_1');
  await app.screenshot('TC_SALE_213_master');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale bill Settings icon
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting');
  await app.sleep(2);
  await app.sleep(1);
  // MR required? = Yes
  await app.select('#txtisMR', 'Yes');
  await app.sleep(2);
  // Pick MR From = Loop
  await app.select('#mrFrom', 'Loop', { note: 'Pick MR From = Loop' });
  // Apply the settings
  await app.press('Escape');
  await app.sleep(10);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Fresh bill with Pick MR From = Loop
  await app.press('Alt+n', { note: 'Fresh bill with Pick MR From = Loop' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Loop: no MR remembered on a fresh bill
  await app.assertValue('[formcontrolname="mrName"]', '');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_20', { insideModal: true });
  await app.sleep(2.5);
  // Party with M.R. = QA_MR_1
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_20"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_20');
  // Loop without a remembered MR: MR from the party ledger
  await app.assertValue('[formcontrolname="mrName"]', 'QA_MR_1');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // New sale bill
    await app.press('Alt+n');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    // Sale bill Settings icon
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Advance Setting');
    await app.sleep(2);
    await app.sleep(1);
    // MR required? = No
    await app.select('#txtisMR', 'No');
    await app.sleep(2);
    // Pick MR From = Loop
    await app.select('#mrFrom', 'Loop', { note: 'Pick MR From = Loop' });
    // Apply the settings
    await app.press('Escape');
    await app.sleep(10);
    // Close the bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    // Exit without saving (asked only when the bill has data)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.sleep(8);
    await app.waitText('QA Billing General');
    await app.press('Alt+H');
    await app.sleep(3);
    // Put MR master back
    await app.setSetting('M.R.Master = No');
    await app.sleep(8);
    await app.waitText('QA Billing General');
    await app.assertSetting('M.R.Master = No');
  });
});
