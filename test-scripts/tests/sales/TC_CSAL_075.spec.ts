// TC_CSAL_075: Credit limit 0 means no limit check
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, credit-limit, boundary, passed
// Preconditions:
//   - Data: party credit limit 0, Follow Strictly
//   - KB: sales-purchase/11 CALC-PO-07 (breach only when limit != 0)
//   - Data: the steps create their own party QA_CL0_<run stamp> with Credit Limit 0 and Follow Strictly
// Expected:
//   - Any bill amount saves without credit limit panel
// Destructive: yes
// spec-hash: aed79f4d3be065f8
import { test, expect } from '../../lib/fixtures';

test('Credit limit 0 means no limit check → in QA Pharma Distribution → pick QA_CL0_ → save → Any bill amount saves without credit limit panel', { tag: ['@TC_CSAL_075', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_075', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave the bill (Esc)
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // Close the party list of the next bill, if one opened
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close button of the bill, if still open
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // New QA_ party, unique per run
  await app.fill('#txtlegername', 'QA_CL0_{now}');
  await app.readValue('#txtlegername', 'pty');
  // Station
  await app.click('#ddlstation');
  await app.press('O');
  await app.press('t');
  await app.sleep(2);
  // Station: Others
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  await app.sleep(1);
  await app.assertValue('#ddlstation', 'Others');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(2);
  // Credit Limit > + Add Details
  await app.click('#btnLimit');
  await app.waitText('Credit Limit Action');
  await app.sleep(1.5);
  await app.click('#txtCreditLimit', { insideModal: true });
  await app.press('Control+a');
  // Credit Limit 0
  await app.fill('#txtCreditLimit', '0', { insideModal: true });
  // Credit Limit Action: Follow Strictly
  await app.select('#ddlCreditLimitAction', 'Follow Strictly');
  // Save the limit
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(2);
  // Save the party
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search the new party
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', '{ctx.pty}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="{ctx.pty}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', '{ctx.pty}');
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
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.sleep(3);
  // Batch window: first batch
  await app.press('Enter', { note: 'Batch window: first batch' });
  await app.sleep(2);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 75
  await app.press('7');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1.5);
  // Rate 100.00
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // Invoice Value 7,500.00 (any amount; limit is 0)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"7,500.00")]');
  // Save
  await app.press('F10');
  await app.sleep(3);
  // No credit limit panel (limit 0 = no check)
  await app.assertNotVisible('xpath=//div[contains(@class,"modal") and contains(.,"Credit Limit Alert")]');
  await app.waitText('Mode Of Payment');
  // Mode Of Payment: SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print window
  await app.waitText('Format');
  await app.screenshot('TC_CSAL_075');
  // Close print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
