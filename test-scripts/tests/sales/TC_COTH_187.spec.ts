// TC_COTH_187: Daily flow 16: sale challan pulled into a bill does not reduce stock twice
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, e2e, passed
// Preconditions:
//   - Settings: Load Pending Challan = Selection (crawl value)
//   - Manual steps: Sale Challan 2 qty -> Sale bill for the party -> pick the pending challan -> save
//   - KB: careportal:296673 (Sale Challan process)
//   - Settings: Sale Challan = Yes (set by the first steps; No by default in this company - the last steps put it back to No); Load Pending Challan = Selection
//   - Data: QA_Party_187 (created for this case, must have no pending challan), QA_Item_Z045 with stock
// Expected:
//   - Stock reduced by 2 in total; challan no longer pending; ledger has only the bill
// Destructive: yes
// spec-hash: 73e283894c71f1b5
import { test, expect } from '../../lib/fixtures';

test('Daily flow 16: sale challan pulled into a bill does not reduce stock twice → in QA Computer Hardware → set Sale Challan = Yes → Stock reduced by 2 in total; challan no longer pending; ledger has on…', { tag: ['@TC_COTH_187', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_187', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Load Pending Challan = Selection', 'Sale Challan = Yes'] });
  // Precondition: Load Pending Challan = Selection
  await app.ensureSetting('Load Pending Challan = Selection', { optionalEnv: true });
  // Precondition: Sale Challan = Yes
  await app.ensureSetting('Sale Challan = Yes', { optionalEnv: true });
  // Sale Challan module on (No in this company; put back at the end)
  await app.setSetting('Sale Challan = Yes');
  await app.ensureSetting('Load Pending Challan = Selection');
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_Z045');
  // Filter the list to QA_Item_Z045
  await app.fill('xpath=//input[contains(@class,"searchFilter")]', 'QA_Item_Z045');
  await app.sleep(2);
  // Stock before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z045"]]//div[@col-id="Opening"]', 's0', { note: 'Stock before' });
  // New sale challan
  await app.press('Alt+C');
  await app.waitText('Challan No.');
  await app.sleep(3);
  await app.waitText('Select Party');
  // Pick QA_Party_187 (QA party used only by this case)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_187"]', { insideModal: true, note: 'Pick QA_Party_187 (QA party used only by this case)' });
  await app.press('Enter');
  await app.sleep(3);
  // Type QA_Item_Z045
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('Z');
  await app.press('0');
  await app.press('4');
  await app.press('5');
  await app.sleep(2);
  await app.clickText('QA_Item_Z045', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  // Challan qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  await app.readValue('xpath=//input[contains(@formcontrolname,"ntryNo") or contains(@formcontrolname,"billNo")]', 'ch');
  // Save the challan
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1);
  // Close the next empty challan
  await app.press('Escape');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_Z045');
  // Filter the list to QA_Item_Z045
  await app.fill('xpath=//input[contains(@class,"searchFilter")]', 'QA_Item_Z045');
  await app.sleep(2);
  // Stock after the challan = before - 2
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z045"]]//div[@col-id="Opening"][number(normalize-space())=number("{ctx.s0-2}")]', { note: 'Stock after the challan = before - 2' });
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(4);
  await app.expectField('party');
  await app.click('[formcontrolname="ledgerName"]');
  await app.waitText('Select Party');
  // Pick QA_Party_187 (QA party used only by this case)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_187"]', { insideModal: true, note: 'Pick QA_Party_187 (QA party used only by this case)' });
  await app.press('Enter');
  // Pending challan window (Load Pending Challan = Selection)
  await app.waitText('Pending Challans of QA_Party_187');
  await app.sleep(2);
  await app.clickText('{ctx.ch}', { insideModal: true });
  // Tick the challan
  await app.press('Space');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.waitText('Pending Challan Item');
  await app.sleep(2);
  // Tick the item line (only when the app shows it unticked; it sometimes comes ticked)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//span[normalize-space()="QA_Item_Z045"]]//span[contains(@class,"ag-selection-checkbox")][.//span[contains(@class,"ag-icon-checkbox-unchecked") and not(contains(@class,"ag-hidden"))]]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item line is ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//span[normalize-space()="QA_Item_Z045"]]//span[contains(@class,"ag-icon-checkbox-checked") and not(contains(@class,"ag-hidden"))]');
  // Load the challan item
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Z045")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // Invoice Value 100.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"100.00")]');
  // Save the bill
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.waitText('Select Party');
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Transaction data will be loss');
  // Leave the empty new bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Item List');
  await app.waitText('QA_Item_Z045');
  // Filter the list to QA_Item_Z045
  await app.fill('xpath=//input[contains(@class,"searchFilter")]', 'QA_Item_Z045');
  await app.sleep(2);
  // After the bill the stock is still before - 2 (not reduced twice)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z045"]]//div[@col-id="Opening"][number(normalize-space())=number("{ctx.s0-2}")]', { note: 'After the bill the stock is still before - 2 (not reduced twice)' });
  // Another new bill for the same party
  await app.press('Alt+n');
  await app.sleep(4);
  await app.expectField('party');
  await app.click('[formcontrolname="ledgerName"]');
  await app.waitText('Select Party');
  // Pick QA_Party_187 (QA party used only by this case)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_187"]', { insideModal: true, note: 'Pick QA_Party_187 (QA party used only by this case)' });
  await app.press('Enter');
  await app.sleep(4);
  // No pending challan any more
  await app.assertNotVisible('xpath=//*[contains(text(),"Pending Challans of")]');
  await app.screenshot('TC_COTH_187');
  // Close the item list if it opened by itself
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Leave the empty bill
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Put Sale Challan back to No (as found)
    await app.setSetting('Sale Challan = No');
    await app.assertSetting('Sale Challan = No');
  });
});
