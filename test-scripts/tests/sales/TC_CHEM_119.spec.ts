// TC_CHEM_119: Sale rate above batch MRP is blocked or warned per "Billing rate greater then M.R.P on sale"
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, mrp, validation, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Billing rate greater then M.R.P on sale (CR 4124, key BillingrategreaterthenMRP, default 2) - test each option
//   - Settings also: Allow to modify Rate and Discount in Sale = Allow (Chemist crawl)
//   - Data: batch MRP 100; type rate 105
//   - KB: registry:setting:4124 (^^^^^^2, 21 Angular uses); careportal:301339 (rate above MRP is not allowed until Control Room 'Billing Rate Greater then MRP' = Yes)
//   - Answered from KB: careportal:301339 - by default the software does not allow a sale rate above MRP; selecting 'Yes' in 'Billing Rate Greater then MRP' allows it. Exact message text is still not in the KB
// Expected:
//   - With the default value the rate 105 (above MRP 100) is not allowed
//   - With 'Billing Rate Greater then MRP' = Yes the rate 105 is accepted and the bill saves
// Destructive: yes
// spec-hash: 88914315cdc04b3b
import { test, expect } from '../../lib/fixtures';

test('Sale rate above batch MRP is blocked or warned per "Billing rate greater then M… → in QA GST Chemist → With the default value the rate 105 (above MRP 100) is not allowed', { tag: ['@TC_CHEM_119', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_119', createsData: false });
  await app.useCompany('QA GST Chemist');
  // Default (2 = No): blocks
  await app.setSetting('Billing rate greater then M.R.P on sale = No');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New Sale Bill
  await app.press('Alt+n');
  // Party list opens
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Item list opens on the product cell
  await app.waitText('Select Item');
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
  await app.sleep(2);
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  // Cursor on quantity
  await app.assertVisible('#txt-unitToEnteredValue-0');
  await app.sleep(1);
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor on the rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('5', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  // Rate 150 > batch M.R.P 120
  await app.assertValue('#txt-salePurchaseRate-0', '150', { note: 'Rate 150 > batch M.R.P 120' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Default: rate above MRP refused
  await app.waitText('All Sale Rates Should Not Be More Than From M.R.P.');
  // Cursor stays on Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.screenshot('TC_CHEM_119_default');
  // Leave the unsaved bill
  await app.press('Alt+h');
  await app.waitText('will be loss', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.setSetting('Billing rate greater then M.R.P on sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New Sale Bill
  await app.press('Alt+n');
  // Party list opens
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Item list opens on the product cell
  await app.waitText('Select Item');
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
  await app.sleep(2);
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  // Cursor on quantity
  await app.assertVisible('#txt-unitToEnteredValue-0');
  await app.sleep(1);
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor on the rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('5', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  // Rate 150 > batch M.R.P 120
  await app.assertValue('#txt-salePurchaseRate-0', '150', { note: 'Rate 150 > batch M.R.P 120' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Yes: no block
  await app.assertNoText('All Sale Rates Should Not Be More Than From M.R.P.');
  // Cursor moved on past Rate
  await app.assertNotVisible('#txt-salePurchaseRate-0:focus');
  // Rate 150 kept on the line
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"][contains(.,"150")]');
  await app.screenshot('TC_CHEM_119_yes');
  await app.cleanup(async () => {
    // Close any open list
    await app.press('Escape', { optional: true });
    await app.sleep(1, { optional: true });
    // Esc Close the bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Exit without saving: Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
  });
});
