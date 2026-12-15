// TC_CHEM_091: Pick M.R. From = Loop: last MR used is remembered for the next bill
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, trade:pharma, mr, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Pick M.R. From = Loop (3) (crawl: Chemist 'Loop')
//   - Manual steps: bill 1 with MR QA_MR_B -> Save; bill 2 for another party
//   - KB: 13-configuration-and-number-series.md 2.4 ('when not Loop (or no remembered MR) the MR is taken from the selected party ledger')
// Expected:
//   - Bill 2 starts with MR QA_MR_B
// Destructive: yes
// spec-hash: e738c4bf4186cdad
import { test, expect } from '../../lib/fixtures';

test('Pick M.R. From = Loop: last MR used is remembered for the next bill → in QA Billing General → set M.R.Master = Yes → pick QA_Pg_20 → save → set M.R.Master = No → Bill 2 starts with MR QA_MR_B', { tag: ['@TC_CHEM_091', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_091', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Pick M.R. From = Loop'] });
  // Precondition: Pick M.R. From = Loop
  await app.ensureSetting('Pick M.R. From = Loop', { optionalEnv: true, note: 'Precondition: Pick M.R. From = Loop' });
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
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open Select MR
  await app.press('Space', { target: '[formcontrolname="mrName"]', note: 'Open Select MR' });
  await app.waitText('Select MR');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_MR_1"]', { insideModal: true });
  await app.sleep(2);
  // Bill 1 MR = QA_MR_1
  await app.assertValue('[formcontrolname="mrName"]', 'QA_MR_1');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Customer Name (mandatory in Billing)
  await app.fill('[formcontrolname="PatientName"]', 'QA_C091', { optional: true });
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment SAVE, if it opens
  await app.click('role=button:SAVE', { optional: true, insideModal: true });
  // Bill 1 saved with M.R. = QA_MR_1
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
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
  // Loop: bill 2 opens with the last MR used
  await app.assertValue('[formcontrolname="mrName"]', 'QA_MR_1');
  await app.screenshot('TC_CHEM_091');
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
