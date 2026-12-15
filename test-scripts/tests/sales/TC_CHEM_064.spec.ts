// TC_CHEM_064: Pharma company cash bill: patient name forced only when Customer Name = Yes
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:pharma, patient, settings, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Pharma crawl values 'Customer Name = No', 'Customer Y-must N-not necessary ? = Yes'
//   - Manual steps: Sale > Bill -> Cash -> item -> Save without customer name; then set Customer Name = Yes and repeat
//   - KB: transaction-flow.md :10527 (CustomerName == 'T' || isChemist); isChemist is false for type 13
// Expected:
//   - Customer Name = No: bill saves. Customer Name = Yes: customer name required
// Destructive: yes
// spec-hash: b8ea22170be53da2
import { test, expect } from '../../lib/fixtures';

test('Pharma company cash bill: patient name forced only when Customer Name = Yes → in QA Pharma Distribution → Customer Name = No: bill saves. Customer Name = Yes: customer name re…', { tag: ['@TC_CHEM_064', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_064', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Pharma crawl values \'Customer Name = No\'', 'Customer Y-must N-not necessary ? = Yes\''] });
  // Precondition: Pharma crawl values 'Customer Name = No'
  await app.ensureSetting('Pharma crawl values \'Customer Name = No\'', { optionalEnv: true });
  // Precondition: Customer Y-must N-not necessary ? = Yes'
  await app.ensureSetting('Customer Y-must N-not necessary ? = Yes\'', { optionalEnv: true });
  await app.setSetting('Customer Name = No');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Pick Cash Account
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true, note: 'Pick Cash Account' });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST18', { insideModal: true });
  await app.sleep(2);
  // Take QA_Item_GST18
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.');
  // Batch QAB18
  await app.press('Enter', { note: 'Batch QAB18' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Customer / patient name left empty
  await app.assertValue('[formcontrolname="PatientName"]', '');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10
  await app.press('F10');
  await app.sleep(3);
  // Mode Of Payment SAVE, if it opens
  await app.click('role=button:SAVE', { optional: true, insideModal: true });
  // Customer Name = No: bill saves without a name
  await app.waitText('Select Format');
  await app.screenshot('TC_CHEM_064_no');
  await app.cleanup(async () => {
    // Close a print popup, if shown
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: leave the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close button of the bill
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.setSetting('Customer Name = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Pick Cash Account
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true, note: 'Pick Cash Account' });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST18', { insideModal: true });
  await app.sleep(2);
  // Take QA_Item_GST18
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.');
  // Batch QAB18
  await app.press('Enter', { note: 'Batch QAB18' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Customer / patient name left empty
  await app.assertValue('[formcontrolname="PatientName"]', '');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10
  await app.press('F10');
  await app.sleep(3);
  await app.screenshot('TC_CHEM_064_yes');
  // Customer Name = Yes: save blocked
  await app.assertNotVisible('xpath=//*[normalize-space()="Select Format"]');
  // Customer / patient name marked required
  await app.assertVisible('[formcontrolname="PatientName"].ng-invalid');
  await app.cleanup(async () => {
    // Close a print popup, if shown
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: leave the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close button of the bill
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
