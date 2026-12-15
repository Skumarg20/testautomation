// TC_MCAU_079: Closing an unsaved sale bill releases the held serial
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:mobile, trade:computer, sales, concurrency, passed
// Preconditions:
//   - Manual steps: Sale Bill -> pick SN1 -> remove the row / close without saving -> new Sale Bill -> serial window
//   - Open question (re-check 2026-11-17): release on close is inferred from API names only; jira:MBC-727 (Done) is a manual un-hold data fix, so holds can stay stuck; no source states when the hold is released
//   - KB: system-kb transaction.md part-39 (saleHoldStock/DeleteParameterizeHoldStock)
//   - Data (made once in this company): group QA_Mobile_Grp (Serial No. Wise, titles Item Serial Number + IMEI, Sale Warranty 12), item QA_Item_IMEI (PCS, MRP 12000, P.Rate 9000, S.Rate 10000), purchase QA-IMEI1 from QA_Supplier with 5 units QASN1..QASN5 / IMEI 356119000000011..015
// Expected:
//   - SN1 is offered again
// Destructive: yes
// spec-hash: 2830668746f4c26c
import { test, expect } from '../../lib/fixtures';

test('Closing an unsaved sale bill releases the held serial → in QA Mobile Trade → go to /dashboard → open Sale Bill → save → SN1 is offered again', { tag: ['@TC_MCAU_079', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_079', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_IMEI');
  // Pick QA_Item_IMEI (serial / IMEI item)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI"]', { insideModal: true, note: 'Pick QA_Item_IMEI (serial / IMEI item)' });
  // Serial window opens at once
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Avl. Serial No: 5
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Avl. Serial No")] and strong[normalize-space()="5"]]');
  // Tick QASN1
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN1"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Selected Serial No: 1
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
  // QASN1 is on the bill (Parameter Info)
  await app.assertVisible('xpath=//*[normalize-space(text())="Parameter Info"]/following::*[normalize-space(text())="QASN1"][1]');
  // Close the bill without saving
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_IMEI');
  // Pick QA_Item_IMEI (serial / IMEI item)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI"]', { insideModal: true, note: 'Pick QA_Item_IMEI (serial / IMEI item)' });
  // Serial window opens at once
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // QASN1 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN1"]]');
  // All 5 serials available again, QASN1 included
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Avl. Serial No")] and strong[normalize-space()="5"]]');
  await app.screenshot('TC_MCAU_079');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
