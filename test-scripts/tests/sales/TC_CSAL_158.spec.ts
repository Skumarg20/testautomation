// TC_CSAL_158: Loss indication with Minimum Margin % warns below the margin even without real loss
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, profit, passed
// Preconditions:
//   - Settings: Loss Indication = Indicate, Loss Calculate on = Cost+Margin, Minimum Margin % = 5
//   - Data: item cost 100; rate 104, then 106
//   - KB: careportal:296820
//   - Settings: Loss Indication = Indicate, Cost+Margin (already so); Minimum Margin % 5 set by the steps in the Sale Bill Settings panel (was 0) and put back to 0
//   - Data: QA_Item_GST12 cost 80, so rates 83 (indicated) and 85 (not) stand in for 104/106 on cost 100
// Expected:
//   - Rate 104 (4% margin) gives an indication; 106 does not; Indicate allows saving
// Destructive: yes
// spec-hash: e2b75230af9b8cf4
import { test, expect } from '../../lib/fixtures';

test('Loss indication with Minimum Margin % warns below the margin even without real… → in QA Computer Hardware → save → Rate 104 (4% margin) gives an indication; 106 does not; Indicate allo…', { tag: ['@TC_CSAL_158', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_158', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Loss Indication = Indicate', 'Loss Calculate on = Cost+Margin', 'Minimum Margin % = 5'] });
  // Precondition: Loss Indication = Indicate
  await app.ensureSetting('Loss Indication = Indicate', { optionalEnv: true });
  // Precondition: Loss Calculate on = Cost+Margin
  await app.ensureSetting('Loss Calculate on = Cost+Margin', { optionalEnv: true });
  // Precondition: Minimum Margin % = 5
  await app.ensureSetting('Minimum Margin % = 5', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Settings icon: Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(2);
  await app.clickText('Advance Setting');
  await app.sleep(2);
  // Loss Indication > Configure
  await app.click('#loss');
  await app.waitText('Minimum Margin % for Margin Loss Indication');
  await app.sleep(1);
  // Net Loss and Margin Loss Indication Required? = Indicate
  await app.select('#NetLossAndMarginLossIndication', 'Indicate');
  // Loss Calculate on = Cost+Margin
  await app.select('#LossCalculateOn', 'Cost+Margin');
  await app.click('#txtminMarginForLossIndication', { insideModal: true });
  await app.press('Control+a');
  // Minimum Margin % = 5
  await app.fill('#txtminMarginForLossIndication', '5', { insideModal: true });
  // Save
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(3);
  // Close the panel
  await app.press('Escape');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 83
  await app.fill('#txt-salePurchaseRate-0', '83', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-0', '83');
  // Rate 83 (cost 80, cost+5% = 84)
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Loss indication: Cost 80, Cost + Margin 84, Value 83, Margin Loss
  await app.assertVisible('xpath=//*[normalize-space()="Margin Loss"]');
  await app.assertText('84.000');
  await app.screenshot('TC_CSAL_158_104');
  // Yes: continue (Indicate)
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-1' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  // Qty 1
  await app.fill('#txt-quantity-1', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-1', '1');
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-1' });
  // Rate 85
  await app.fill('#txt-salePurchaseRate-1', '85', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-1', '85');
  // Rate 85 (above cost + 5%)
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(2);
  // No loss indication at 85
  await app.assertNotVisible('xpath=//*[normalize-space()="Margin Loss"]');
  await app.press('Enter');
  await app.sleep(2);
  // Two lines 83 + 85
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"168.000")]');
  // Indicate allows saving
  await app.press('F10');
  // Confirm a loss question at save, if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Bill saved
  await app.waitText('Select Format');
  await app.screenshot('TC_CSAL_158');
  await app.press('Escape');
  await app.sleep(4);
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // New Sale Bill
    await app.press('Alt+n');
    await app.sleep(5);
    await app.waitText('Select Party');
    await app.sleep(1);
    // Party QA_Party_Debtor
    await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
    await app.press('Enter');
    await app.sleep(3);
    // Settings icon: Sale Bill Setting panel
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(2);
    await app.clickText('Advance Setting');
    await app.sleep(2);
    // Loss Indication > Configure
    await app.click('#loss');
    await app.waitText('Minimum Margin % for Margin Loss Indication');
    await app.sleep(1);
    // Net Loss and Margin Loss Indication Required? = Indicate
    await app.select('#NetLossAndMarginLossIndication', 'Indicate');
    // Loss Calculate on = Cost+Margin
    await app.select('#LossCalculateOn', 'Cost+Margin');
    await app.click('#txtminMarginForLossIndication', { insideModal: true });
    await app.press('Control+a');
    // Minimum Margin % = 0
    await app.fill('#txtminMarginForLossIndication', '0', { insideModal: true });
    // Save
    await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
    await app.sleep(3);
    // Close the panel
    await app.press('Escape');
    await app.sleep(3);
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
