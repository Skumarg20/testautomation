// TC_CSAL_062: Cursor wait on Additional Ledgers = Yes - charges are asked while saving without Tab
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, charges, passed
// Preconditions:
//   - Settings: Cursor wait on Additional Ledgers in Billing = Yes
//   - Manual steps: Sale > Bill -> item -> Save
//   - KB: careportal:296774
//   - Settings: Cursor wait on Additional Ledgers in Billing set to Yes in the sale bill Settings panel (#txtcursorwaitonadditionaledger) and put back to Wait on Tab by the steps
// Expected:
//   - The additional charges section is offered at save time
// Destructive: yes
// spec-hash: afa13819d30c26e0
import { test, expect } from '../../lib/fixtures';

test('Cursor wait on Additional Ledgers = Yes - charges are asked while saving withou… → in QA Pharma Distribution → open Sale Bill → save → The additional charges section is offered at save time', { tag: ['@TC_CSAL_062', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_062', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Cursor wait on Additional Ledgers in Billing = Yes'] });
  // Precondition: Cursor wait on Additional Ledgers in Billing = Yes
  await app.ensureSetting('Cursor wait on Additional Ledgers in Billing = Yes', { optionalEnv: true });
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting');
  // Cursor wait on Additional Ledgers in Billing = Yes
  await app.select('#txtcursorwaitonadditionaledger', 'Yes');
  // Close the panel
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB1
  await app.press('Enter', { note: 'Batch QAB1' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Save without Tab
  await app.press('F10');
  await app.sleep(2.5);
  // Additional Details grid gets a ledger cell
  await app.assertVisible('xpath=//input[starts-with(@id,"txt-ledgerLinkID-")][@id=//input[starts-with(@id,"txt-ledgerLinkID-")]/@id]');
  // F10 puts the cursor in the Additional Details (charges) grid
  await app.assertVisible('input[id^="txt-ledgerLinkID-"]:focus');
  // Mode Of Payment not yet: charges are asked first
  await app.assertNotVisible('#BalanceAdjusted');
  await app.screenshot('TC_CSAL_062');
  // Leave the charges grid (back to the product grid)
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // New bill, to put the setting back
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Basic Setting');
  // Put it back: Wait on Tab
  await app.select('#txtcursorwaitonadditionaledger', 'Wait on Tab');
  // Close the panel
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.sleep(1);
  // Close the empty bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(3);
});
