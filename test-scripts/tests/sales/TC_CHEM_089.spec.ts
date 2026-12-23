// TC_CHEM_089: Pick M.R. From = Master: MR is taken from the selected party ledger
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, mr, settings, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Pick M.R. From (CR 177) = Master (1)
//   - Data: party QA_PARTY whose ledger has MR QA_MR_A
//   - Manual steps: Sale > Bill -> party QA_PARTY
//   - KB: 13-configuration-and-number-series.md 2.4 P3 (MrFromEnum 1 Master, 2 Direct, 3 Loop; MR taken from the party ledger's mrlinkid, S:6049-6075)
// Expected:
//   - MR field shows QA_MR_A automatically
// Destructive: yes
// spec-hash: 5088ec94dc08bf5f
import { test, expect } from '../../lib/fixtures';

// 16-Dec-2026 sheet-step conversion: NOT converted (no recorded way to create an M.R. master or link it to a party). This old AI script (never run) is kept but
// switched off so it can never run by mistake; see artifacts/convert/REPORT.md.
test.fixme(true, 'no recorded way to create an M.R. master or link it to a party');

test('Pick M.R. From = Master: MR is taken from the selected party ledger → in QA Billing General → set M.R.Master = Yes → pick QA_Pg_20 → set M.R.Master = No → MR field shows QA_MR_A automatically', { tag: ['@TC_CHEM_089', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_089', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Pick M.R. From = Master'] });
  // Precondition: Pick M.R. From = Master
  await app.ensureSetting('Pick M.R. From = Master', { optionalEnv: true, note: 'Precondition: Pick M.R. From = Master' });
  await app.press('Alt+H');
  await app.sleep(2);
  // MR master on (the bill shows the MR field)
  await app.setSetting('M.R.Master = Yes');
  await app.sleep(5);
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
  await app.click('#ddlstation');
  await app.press('Control+A', { target: '#ddlstation' });
  await app.fill('#ddlstation', 'Others');
  await app.sleep(2.5);
  await app.click('xpath=//*[@role="option"][normalize-space()="Others"]');
  await app.sleep(1);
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
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Update")]', { insideModal: true });
  await app.sleep(2);
  // Update the party (M.R. = QA_MR_1)
  await app.click('xpath=//button[contains(normalize-space(),"Update") and contains(normalize-space(),"F10")]');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(5);
  await app.sleep(5);
  await app.sleep(5);
  // The app reloads after the ledger update
  await app.useCompany('QA Billing General');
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
  await app.sleep(3);
  // MR required?
  await app.select('#txtisMR', 'Yes');
  await app.sleep(2);
  // Pick MR From
  await app.select('#mrFrom', 'Master', { note: 'Pick MR From' });
  // Apply the settings
  await app.press('Escape');
  await app.sleep(5);
  await app.sleep(5);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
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
  // Master: MR taken from the party ledger
  await app.assertValue('[formcontrolname="mrName"]', 'QA_MR_1');
  await app.screenshot('TC_CHEM_089');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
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
    await app.sleep(3);
    // MR required?
    await app.select('#txtisMR', 'No');
    await app.sleep(2);
    // Pick MR From
    await app.select('#mrFrom', 'Loop', { note: 'Pick MR From' });
    // Apply the settings
    await app.press('Escape');
    await app.sleep(5);
    await app.sleep(5);
    // Close the bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    // Exit without saving
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(3);
    // Put MR master back
    await app.setSetting('M.R.Master = No');
  });
});
