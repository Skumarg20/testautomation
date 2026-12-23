// TC_MCAU_047: Regression: IMEI entered in opening stock is offered at billing (MBC-2822)
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:mobile, sales, regression, passed
// Preconditions:
//   - Data: mobile item with opening stock serial/IMEI entered through item opening
//   - Manual steps: Sale > Bill -> Create -> add the item -> Qty 1 -> serial selection window
//   - KB: jira:MBC-2822 ('mobile phone IMEI No. not showing at the time of billing while it is available in the opening', Done)
//   - Data: QA_Item_IMEI_OP (serial item, group QA_Mobile_Grp, created 2026-11-19); each run adds one opening serial
// Expected:
//   - The opening IMEI is listed in the sale serial window and can be selected
// Destructive: yes
// spec-hash: 2f81cdc6da2acddb
import { test, expect } from '../../lib/fixtures';

test('Regression: IMEI entered in opening stock is offered at billing (MBC-2822) → in QA Mobile Trade → go to /dashboard → The opening IMEI is listed in the sale serial window and can be selec…', { tag: ['@TC_MCAU_047', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_047', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Master > Opening Balance > Stock (Store List)
  await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock (Store List)' });
  await app.sleep(2);
  // Main Store
  await app.click('xpath=//*[normalize-space(text())="Main Store"]');
  // Open the store's item opening list
  await app.press('Enter');
  await app.waitText('QA_Item_IMEI_OP');
  // Opening Stock qty of the serial item (this run adds serial QAOP<qty+1>-1)
  await app.readValue('xpath=//div[@role="row"][.//*[normalize-space(text())="QA_Item_IMEI_OP"]]//div[@col-id="OpeningQty"]', 'op', { note: 'Opening Stock qty of the serial item (this run adds serial QAOP<qty+1>-1)' });
  // QA_Item_IMEI_OP
  await app.click('xpath=//*[normalize-space(text())="QA_Item_IMEI_OP"]');
  // Open its opening serial list
  await app.press('Enter');
  await app.waitText('Generate Auto Item Serial Numbers');
  await app.sleep(1);
  // Item Qty 1
  await app.fill('#qty', '1', { insideModal: true });
  // Starting Serial No. (unique per run)
  await app.fill('#startAutoNo', 'QAOP{ctx.op+1}-1', { insideModal: true });
  // Save (generate)
  await app.click('#save', { insideModal: true });
  await app.sleep(2);
  // New opening serial is in the opening list
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="paramPredefineConfig1" and normalize-space()="QAOP{ctx.op+1}-1"]]');
  // F10 Save the item opening
  await app.click('xpath=//button[contains(normalize-space(),"Save") and contains(.,"F10")]');
  await app.sleep(3);
  await app.screenshot('TC_MCAU_047_opening');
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
  // Space in Party Name opens the Select Party window
  await app.press('Space', { note: 'Space in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_IMEI_OP');
  // Pick QA_Item_IMEI_OP (serial / IMEI item)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI_OP"]', { insideModal: true, note: 'Pick QA_Item_IMEI_OP (serial / IMEI item)' });
  // Serial window opens at once
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // QAOP{ctx.op+1}-1 is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-1"]]');
  // Tick QAOP{ctx.op+1}-1
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-1"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Selected Serial No: 1
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
  // The opening serial is on the bill (Parameter Info)
  await app.assertVisible('xpath=//*[normalize-space(text())="Parameter Info"]/following::*[normalize-space(text())="QAOP{ctx.op+1}-1"][1]');
  await app.screenshot('TC_MCAU_047');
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
