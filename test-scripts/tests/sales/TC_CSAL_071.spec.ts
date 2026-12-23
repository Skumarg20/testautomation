// TC_CSAL_071: Credit limit 'Only Indicate' - breach shows the credit limit panel but the bill can be saved
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, credit-limit, passed
// Preconditions:
//   - Data: party QA_Credit with Credit Limit Rs 500 (Others > Credit Limit > Add Details), action Only Indicate, balance 0
//   - Manual steps: Sale > Bill -> QA_Credit -> items worth 600 -> Save
//   - KB: careportal:307274; glossary 'credit limit' (1 only indicate = confirmation); lookup 1062
//   - Data: the steps create the QA_ party themselves ({{party_name}}, Credit Limit 500 INR, Only Indicate, opening 0)
// Expected:
//   - Credit limit panel shows party limit 500, balance, difference 100 and asks to continue
//   - Choosing to continue saves the bill
// Destructive: yes
// spec-hash: 215755034ca171a0
import { test, expect } from '../../lib/fixtures';

test('Credit limit \'Only Indicate\' - breach shows the credit limit panel but the bill… → in QA Grocery → save → pick QA_Item_GST12 → Credit limit panel shows party limit 500, balance, difference 100 and…', { tag: ['@TC_CSAL_071', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_071', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Grocery');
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
  // New QA_ party
  // TODO(key:unique per run): unknown step key 'unique per run' = None (looks like a YAML typo; ignored by the Python runner)
  await app.fill('#txtlegername', '{{party_name}}');
  await app.readValue('#txtlegername', 'pty');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Others tab (careportal 307274 - Credit Limit is there)
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(2);
  await app.screenshot('TC_CSAL_071_tab');
  // EXPECTED: Others tab shows Credit Limit + Add Details (app keeps the GST/Tax Details tab - defect)
  await app.assertVisible('xpath=//label[normalize-space()="Credit Limit"]');
  // Credit Limit > + Add Details
  await app.click('xpath=//label[normalize-space()="Credit Limit"]/following::button[1]');
  await app.waitText('Credit Limit Action');
  await app.sleep(1);
  await app.click('#txtCreditLimit', { insideModal: true });
  await app.press('Control+a');
  // Credit Limit INR 500
  await app.fill('#txtCreditLimit', '500', { insideModal: true });
  // Credit Limit Action: Only Indicate
  await app.select('#ddlCreditLimitAction', 'Only Indicate');
  // Save the limit
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(2);
  // Save the party (opening balance 0)
  await app.press('F10', { note: 'Save the party (opening balance 0)' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Ask Party in Retail Billing = Ask on Spacebar (put back to Don't Ask at the end)
  await app.select('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.sleep(2);
  await app.assertValue('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  // Close the panel (applies)
  await app.press('Escape');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Search the new party
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', '{ctx.pty}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="{ctx.pty}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', '{ctx.pty}');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Space opens the item list
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Space opens the item list' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12 (M.R.P 120)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12 (M.R.P 120)' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('5', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '5');
  // Qty 5
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Invoice Value 600.00 (5 x 120), above the 500 limit
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"600.00")]');
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Save
  await app.press('F10');
  await app.sleep(1.5);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.sleep(3);
  // Credit limit panel
  await app.waitText('Credit Limit Alert');
  // Party Limit 500.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Party Limit") and contains(normalize-space(.),"500.00") and not(.//*[contains(normalize-space(.),"Party Balance")]) and not(.//*[contains(normalize-space(.),"Difference")])]');
  // Party Balance 600.00 (0 + this bill)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Party Balance") and contains(normalize-space(.),"600.00") and not(.//*[contains(normalize-space(.),"Party Limit")]) and not(.//*[contains(normalize-space(.),"Difference")])]', { note: 'Party Balance 600.00 (0 + this bill)' });
  // Difference 100.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Difference") and contains(normalize-space(.),"100.00") and not(.//*[contains(normalize-space(.),"Party Limit")]) and not(.//*[contains(normalize-space(.),"Party Balance")])]');
  await app.screenshot('TC_CSAL_071_panel');
  // Continue (Yes)
  await app.click('xpath=(//button[normalize-space()="Yes"][ancestor::*[contains(.,"CREDIT LIMIT EXCEED")]])[last()]', { insideModal: true });
  await app.sleep(3);
  await app.sleep(2);
  // Save again (after Yes the cursor goes to the customer Mobile No.)
  await app.press('F10');
  await app.sleep(1.5);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.sleep(4);
  // Mode Of Payment window
  await app.assertVisible('#BalanceAdjusted');
  // SAVE in Mode Of Payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Only Indicate: the bill over the limit is saved
  await app.waitText('Sale Bill Saved Successfully');
  await app.screenshot('TC_CSAL_071_saved');
  // Close the print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Clean-up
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
    await app.sleep(1);
    // Fresh bill to put the panel back
    await app.press('Alt+n');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Basic Setting', { insideModal: true });
    // Ask Party in Retail Billing back to Don't Ask
    await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask');
    await app.sleep(2);
    await app.assertValue('#txtaskpartyinretailbilling', 'Don\'t Ask');
    await app.press('Escape');
    await app.sleep(3);
    // Close the empty bill
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
