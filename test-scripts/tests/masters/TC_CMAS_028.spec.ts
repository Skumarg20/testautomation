// TC_CMAS_028: Party wise Brk/Exp rate is used in the Brk/Exp entry
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, positive, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Brk/Exp Entry = Yes
//   - Manual steps: Ledger -> QA_Brk_Party -> Edit -> Others -> Add Details -> Brk/Exp Rate window -> Sale Rate 'M.R.P' -> Update -> Update; then make a Brk/Exp entry for this party
//   - KB: careportal:296960
// Expected:
//   - The Brk/Exp entry picks M.R.P for this party
// Destructive: yes
// spec-hash: bcae37d712157d65
import { test, expect } from '../../lib/fixtures';

test('Party wise Brk/Exp rate is used in the Brk/Exp entry → in QA Chemist → set Brk/Exp Entry = Yes → pick QA_Brk028_ → save → open Purchase Brk Exp → The Brk/Exp entry picks M.R.P for this party', { tag: ['@TC_CMAS_028', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_028', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Brk/Exp Entry = Yes'] });
  // Precondition: Brk/Exp Entry = Yes
  await app.ensureSetting('Brk/Exp Entry = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Precondition from the case
  await app.setSetting('Brk/Exp Entry = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_Brk028_{now}');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(2);
  // Brk/Exp Rate: + Add Details
  await app.click('xpath=//label[contains(normalize-space(),"Brk/Exp")]/following::button[1]');
  await app.sleep(2);
  // Sale Rate: M.R.P
  await app.select('xpath=//ngb-modal-window//label[contains(normalize-space(),"Sale Rate")]/following::select[1]', 'M.R.P', { insideModal: true });
  // Update the popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Update") or contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Brk/Exp entry
  await app.openScreen('purchase_brk_exp');
  await app.sleep(4);
  await app.click('[formcontrolname="ledgerName"]', { optional: true });
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', optional: true });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Brk028_{now}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Brk028_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Brk028_{now}');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Space opens the item list
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Space opens the item list' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(2);
  // MRP/batch window (only when shown)
  await app.waitText('Closing Qty.', { optional: true, timeoutMs: 3000, note: 'MRP/batch window (only when shown)' });
  // Take the first MRP/batch line (if the window is shown)
  await app.press('Enter', { optional: true, note: 'Take the first MRP/batch line (if the window is shown)' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.press('1', { target: '#txt-unitToEnteredValue-0', optional: true });
  // Qty 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0', optional: true });
  await app.sleep(1);
  // MRP of the line
  await app.readValue('xpath=//div[@row-index="0"]//div[@col-id="mrp" or @col-id="MRP"]', 'mrp028');
  // Rate of the line
  await app.readValue('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]', 'rate028');
  // Brk/Exp Rate = M.R.P for the party
  await app.assertSame('{ctx.rate028}', '{ctx.mrp028}');
  await app.screenshot('TC_CMAS_028');
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
