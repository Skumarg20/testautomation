// TC_CSAL_152: Ask Bill Remarks = Yes opens the remark window at save; '~' opens it during entry
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, keyboard, passed
// Preconditions:
//   - Settings: Control Room > Ask Bill Remarks = Yes (CR 4123)
//   - Manual steps: Sale > Bill -> items -> press ~ ; then Save
//   - KB: careportal:298143; sales-purchase/02 2.6 (4123: '~' shortcut, save)
//   - Setting: Control Room Ask Bill Remarks set to Yes by the steps and back to No (as found)
//   - QA Grocery has Multi Unit on (since 2026-11-19): the Qty cell is #txt-unitToEnteredValue-0
// Expected:
//   - Remark window opens; the remark is saved with the bill and shown when reopened
//   - With No no remark window appears
// Destructive: yes
// spec-hash: aa438808539cc4a7
import { test, expect } from '../../lib/fixtures';

test('Ask Bill Remarks = Yes opens the remark window at save; \'~\' opens it during ent… → in QA Grocery → set Ask Bill Remarks = Yes → Remark window opens; the remark is saved with the bill and shown when…', { tag: ['@TC_CSAL_152', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_152', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Ask Bill Remarks = Yes'] });
  // Precondition: Ask Bill Remarks = Yes
  await app.ensureSetting('Ask Bill Remarks = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Control Room Ask Bill Remarks (CR 4123) = Yes
  await app.setSetting('Ask Bill Remarks = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Bill number of this bill
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Typing opens Select Item
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the M.R.P 120 lot
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell (Unit-1, multi unit is on in QA Grocery)
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // ~ opens the remark window during entry
  await app.press('~');
  await app.sleep(2);
  await app.waitText('Bill Details');
  // Bill Remark box
  await app.assertVisible('#txtreason:focus');
  // Remark
  await app.fill('#txtreason', 'QA_RMK_{ctx.bno}', { insideModal: true });
  // Save the remark
  await app.press('F10', { target: '#txtreason' });
  await app.sleep(2);
  await app.assertNotVisible('#txtreason');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Customer Name (mandatory in QA Grocery)
  await app.fill('[formcontrolname="PatientName"]', 'QA_C152');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Remark window opens at save
  await app.waitText('Bill Remark');
  // It shows the remark typed with ~
  await app.assertValue('#txtreason', 'QA_RMK_{ctx.bno}');
  await app.screenshot('TC_CSAL_152_save');
  // Save remark
  await app.press('F10', { target: '#txtreason' });
  await app.sleep(2);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
  // Save payment (Cash)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Print popup after save
  await app.waitText('Select Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Esc Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // The saved bill
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]');
  await app.sleep(2);
  // Remarks of the bill show the remark
  await app.assertVisible('xpath=//*[normalize-space(text())="Remarks"]/following::*[normalize-space()="QA_RMK_{ctx.bno}"][1]');
  await app.screenshot('TC_CSAL_152_list');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.cleanup(async () => {
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Again Esc if a Select Store popup came first
    await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    // Back to No
    await app.setSetting('Ask Bill Remarks = No');
    await app.press('Alt+H');
    await app.sleep(2);
  });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Typing opens Select Item
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the M.R.P 120 lot
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell (Unit-1, multi unit is on in QA Grocery)
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // ~ with Ask Bill Remarks = No
  await app.press('~');
  await app.sleep(2);
  // No remark window
  await app.assertNotVisible('#txtreason');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.fill('[formcontrolname="PatientName"]', 'QA_C152');
  await app.press('F10');
  await app.sleep(2);
  // Second F10 (bill discount)
  await app.press('F10', { optional: true });
  await app.sleep(1);
  // Straight to payment
  await app.waitText('Mode Of Payment');
  // No remark window at save
  await app.assertNotVisible('#txtreason');
  // Close Mode Of Payment (bill not saved)
  await app.press('Escape');
  await app.sleep(2);
  await app.cleanup(async () => {
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Again Esc if a Select Store popup came first
    await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Again Esc if a Select Store popup came first
    await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    await app.waitText('Getting Started');
  });
});
