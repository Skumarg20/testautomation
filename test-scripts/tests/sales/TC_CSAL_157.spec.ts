// TC_CSAL_157: Loss on bill set to Forcefully blocks saving even when the next row is clicked with the mouse (MBC-3258)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, settings, profit, regression, passed
// Preconditions:
//   - Settings: Sale Bill > Settings > Loss Indication = Forcefully, Loss Calculate on = Cost
//   - Data: item cost 100
//   - Manual steps: rate 90 -> click next row with mouse -> Save
//   - KB: careportal:296820; jira:MBC-3258
//   - Settings: Sale Bill > Settings > Advance Setting > Loss Indication: Forcefully, Loss Calculate on = Cost (set by the steps; restored to the company values Indicate / Cost+Margin)
// Expected:
//   - Loss indication shown and bill cannot be saved at a loss
// Destructive: yes
// spec-hash: e2b961c11f9a3f6d
import { test, expect } from '../../lib/fixtures';

test('Loss on bill set to Forcefully blocks saving even when the next row is clicked… → in QA Mobile Trade → go to /dashboard → open Sale Bill → Loss indication shown and bill cannot be saved at a loss', { tag: ['@TC_CSAL_157', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_157', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Loss Indication = Forcefully', 'Loss Calculate on = Cost'] });
  // Precondition: Loss Indication = Forcefully
  await app.ensureSetting('Loss Indication = Forcefully', { optionalEnv: true });
  // Precondition: Loss Calculate on = Cost
  await app.ensureSetting('Loss Calculate on = Cost', { optionalEnv: true });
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
  // Settings icon on the bill
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  await app.sleep(1);
  // Loss Indication > Configure
  await app.click('#loss', { insideModal: true });
  await app.waitText('Loss Calculate on');
  // Net Loss and Margin Loss Indication Required? = Forcefully
  await app.select('#NetLossAndMarginLossIndication', 'Forcefully');
  // Loss Calculate on = Cost
  await app.select('#LossCalculateOn', 'Cost');
  // Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Loss Calculate on")]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(1);
  // First product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  // QA_Item_GST5 (cost 40)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 10 (below cost 40)
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '10');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Loss indication: Details window (Cost 40.00, Value 10.00, Loss Amt. 30.00)
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Loss Amt.") and contains(.,"Net Loss")]');
  // Loss Amt. 30.00
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"30.00")]');
  await app.screenshot('TC_CSAL_157_loss');
  // Ok
  await app.click('#btnOk', { insideModal: true });
  await app.sleep(1.5);
  // Click a next row with the mouse
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1.5);
  // F10: Bill Discount
  await app.press('F10');
  await app.sleep(2);
  // F10: save
  await app.press('F10');
  await app.sleep(3);
  // Click Save as well
  await app.click('xpath=//button[contains(normalize-space(),"Save") and contains(.,"F10")]');
  await app.sleep(3);
  // No 'Saved Successfully'
  await app.assertNotVisible('xpath=//*[contains(text(),"Saved Successfully")]');
  // No print window: the bill was not saved
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Format")]');
  // Still on the unsaved 10.00 bill
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"10.00")]');
  await app.screenshot('TC_CSAL_157');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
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
    // Settings icon on the bill
    await app.click('#aControlRoomSetting', { optional: true });
    await app.waitText('Sale Bill Setting', { optional: true });
    await app.clickText('Advance Setting', { optional: true, insideModal: true });
    await app.sleep(1, { optional: true });
    // Loss Indication > Configure
    await app.click('#loss', { optional: true, insideModal: true });
    await app.waitText('Loss Calculate on', { optional: true });
    // Net Loss and Margin Loss Indication Required? = Indicate
    await app.select('#NetLossAndMarginLossIndication', 'Indicate', { optional: true });
    // Loss Calculate on = Cost+Margin
    await app.select('#LossCalculateOn', 'Cost+Margin', { optional: true });
    // Save
    await app.click('xpath=//ngb-modal-window[contains(.,"Loss Calculate on")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
    // Close the settings panel
    await app.click('button.itemcontrolClose >> visible=true', { optional: true });
    await app.sleep(1, { optional: true });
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
