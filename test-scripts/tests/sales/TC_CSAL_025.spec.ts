// TC_CSAL_025: Delete key on a grid row asks 'Are you sure want to delete the selected Record?'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, keyboard, edit, passed
// Preconditions:
//   - Data: saved QA_ bill with two items
//   - Manual steps: Sale > Bill list -> open bill -> select second item row -> Delete -> Yes -> Save
//   - KB: careportal:296898
// Expected:
//   - Delete key on a grid row asks Do you want to delete this Item- <item> ?; No keeps the row
//   - Yes removes the row and the totals follow (invoice value without that line)
// spec-hash: cf0acc5ba6408d4f
import { test, expect } from '../../lib/fixtures';

test('Delete key on a grid row asks \'Are you sure want to delete the selected Record?\' → in QA GST Billing General → Delete key on a grid row asks Do you want to delete this Item- <item>…', { tag: ['@TC_CSAL_025', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_025', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Type QA_Item_GST12 (the item list opens and filters)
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
  await app.sleep(4);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Type QA_Item_GST5 (the item list opens and filters)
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
  await app.press('5');
  await app.sleep(4);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take QA_Item_GST5
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-1');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-1');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-1');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-2');
  await app.sleep(1);
  await app.sleep(1);
  // Select the second item row
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]', { note: 'Select the second item row' });
  await app.sleep(1);
  // Delete key on the row
  await app.press('Delete');
  // Confirmation
  await app.waitText('Do you want to delete this');
  // No
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(2);
  // No keeps the row (QA_Item_GST5, amount 50.00)
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="DisplayAmount"][contains(normalize-space(.),"50.00")]');
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Delete');
  await app.waitText('Do you want to delete this');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Yes removes the row (no 50.00 line left)
  await app.assertNotVisible('xpath=//div[@col-id="DisplayAmount"][contains(normalize-space(.),"50.00")]');
  // Totals follow: only QA_Item_GST12 100 + 12% = 112.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
  await app.screenshot('TC_CSAL_025');
  await app.sleep(2);
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { insideModal: true });
  await app.sleep(2);
  // Confirmation (exit without saving / data will be lost)
  await app.assertVisible('xpath=//ngb-modal-window//button[@id="btnYes"]');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
});
