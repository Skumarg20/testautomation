// TC_CSAL_009: Party balance and due shown in the bill header are hidden for the Cash ledger
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, ui, app_defect
// Preconditions:
//   - Settings: Control Room > Showing Customer/Patient Wise Balance in Transaction = Yes
//   - Manual steps: Sale > Bill > Create -> select a credit party, then change to Cash ledger
//   - KB: sales-purchase/16a N8 (header Balance/Due hidden by iscashledger, processout.html:80)
//   - Settings: Showing Customer/Patient Wise Balance in Transaction = Yes during the case (No in this company; set and put back by the steps)
// Expected:
//   - Credit party: Balance/Due appears in the header
//   - Cash ledger: the Due Amount block is not shown (KB 11 H2: Balance stays)
// Known issue: yes
// Destructive: yes
// spec-hash: 9851eb3d49438b68
import { test, expect } from '../../lib/fixtures';

test('Party balance and due shown in the bill header are hidden for the Cash ledger → in QA Computer Hardware → Credit party: Balance/Due appears in the header', { tag: ['@TC_CSAL_009', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_009', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Showing Customer/Patient Wise Balance in Transaction = Yes'] });
  // Precondition: Showing Customer/Patient Wise Balance in Transaction = Yes
  await app.ensureSetting('Showing Customer/Patient Wise Balance in Transaction = Yes', { optionalEnv: true, note: 'Precondition: Showing Customer/Patient Wise Balance in Transaction = Yes' });
  await app.press('Alt+H');
  await app.sleep(3);
  // Precondition (No in this company; put back at the end)
  await app.setSetting('Showing Customer/Patient Wise Balance in Transaction = Yes');
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(4);
  await app.expectField('party');
  await app.sleep(2);
  // Party field
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(1);
  // Typing opens the party list
  await app.press('q', { note: 'Typing opens the party list' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // Close the item list if it opened by itself
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Credit party: Balance shown in the header
  await app.assertVisible('xpath=//*[starts-with(normalize-space(text()),"Balance :")]', { note: 'Credit party: Balance shown in the header' });
  // Credit party: Due Amount shown
  await app.assertVisible('xpath=//*[starts-with(normalize-space(text()),"Due Amount")]');
  await app.screenshot('TC_CSAL_009_credit');
  // Party field
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(1);
  // Typing opens the party list
  await app.press('c', { note: 'Typing opens the party list' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Pick Cash Account
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true, note: 'Pick Cash Account' });
  await app.press('Enter');
  await app.sleep(3);
  // Close the item list if it opened by itself
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_CSAL_009');
  // Cash ledger: Due Amount hidden (KB: hidden when iscashledger)
  await app.assertNotVisible('xpath=//*[starts-with(normalize-space(text()),"Due Amount")]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Put it back (as found)
    await app.setSetting('Showing Customer/Patient Wise Balance in Transaction = No');
    await app.assertSetting('Showing Customer/Patient Wise Balance in Transaction = No');
  });
});
