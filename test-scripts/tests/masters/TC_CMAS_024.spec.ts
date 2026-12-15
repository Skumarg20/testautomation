// TC_CMAS_024: Sale bill above the party credit limit is flagged
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, calculation, negative, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Data: QA_Credit_Party limit 5000, balance 0
//   - Manual steps: Sale > Bill -> QA_Credit_Party -> items worth 6000 -> Save
//   - KB: 11-payment-outstanding-and-ledger.md CALC-PO-07 (breach when limit != 0 and available < total invoice; available = limit - balance for a Dr balance); careportal:307274#1
//   - Answered from KB: careportal:307274 - 'Only Indicate: The software will display a warning popup only when the credit limit amount is exceeded'; 'Follow Strictly: ... a warning popup ... and the user will be unable to generate a bill unless they modify the amount'. Run once per Credit Limit Action.
// Expected:
//   - Credit Limit Action = Only Indicate: a credit-limit warning popup appears (excess 1000) and the bill can still be saved
//   - Credit Limit Action = Follow Strictly: the warning popup appears and the bill cannot be saved until the amount is reduced to within the limit
// Destructive: yes
// spec-hash: eacfe932fedde6fa
import { test, expect } from '../../lib/fixtures';

test('Sale bill above the party credit limit is flagged → in QA Grocery → pick QA_Crd024_ → save → pick QA_Item_GST12 → Credit Limit Action = Only Indicate: a credit-limit warning popup app…', { tag: ['@TC_CMAS_024', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_024', createsData: true });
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
  // Ledger Name
  await app.fill('#txtlegername', 'QA_Crd024_{now}');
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
  // Credit Limit > + Add Details
  await app.click('xpath=//label[normalize-space()="Credit Limit"]/following::button[1]');
  await app.waitText('Credit Limit Action');
  await app.sleep(1);
  await app.click('#txtCreditLimit', { insideModal: true });
  await app.press('Control+a');
  // Credit Limit 500
  await app.fill('#txtCreditLimit', '500', { insideModal: true });
  // Credit Limit Action: Only Indicate
  await app.select('#ddlCreditLimitAction', 'Only Indicate');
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
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Ask Party in Retail Billing = Ask on Spacebar (put back at the end)
  await app.select('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.sleep(2);
  // Close the panel (applies)
  await app.press('Escape');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Crd024_{now}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Crd024_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Crd024_{now}');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Pick QA_Item_GST12 (M.R.P 120)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12 (M.R.P 120)' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('5', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  // Qty 5
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // 600.00 above the 500 limit
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"600.00")]');
  await app.press('F10');
  await app.sleep(1.5);
  // Save (second F10)
  await app.press('F10');
  await app.sleep(3);
  // Only Indicate: warning panel
  await app.waitText('Credit Limit Alert');
  // Excess 100.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Difference") and contains(normalize-space(.),"100.00")]');
  await app.screenshot('TC_CMAS_024_indicate');
  // Continue (Yes)
  await app.click('xpath=(//button[normalize-space()="Yes"][ancestor::*[contains(.,"CREDIT LIMIT EXCEED")]])[last()]', { insideModal: true });
  await app.sleep(3);
  await app.press('F10');
  await app.sleep(1.5);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.sleep(4);
  // Mode Of Payment window
  await app.assertVisible('#BalanceAdjusted');
  // SAVE in Mode Of Payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.waitText('Sale Bill Saved Successfully');
  // Close the print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Crd024_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Crd024_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Crd024_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Crd024_{now}');
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(2);
  // Credit Limit > + Add Details
  await app.click('xpath=//label[normalize-space()="Credit Limit"]/following::button[1]');
  await app.waitText('Credit Limit Action');
  await app.sleep(1);
  await app.click('#txtCreditLimit', { insideModal: true });
  await app.press('Control+a');
  // Credit Limit 500
  await app.fill('#txtCreditLimit', '500', { insideModal: true });
  // Credit Limit Action: Follow Strictly
  await app.select('#ddlCreditLimitAction', 'Follow Strictly');
  // Save the limit
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(2);
  // F10 Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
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
  // Ask Party in Retail Billing = Ask on Spacebar (put back at the end)
  await app.select('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.sleep(2);
  // Close the panel (applies)
  await app.press('Escape');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Crd024_{now}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Crd024_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Crd024_{now}');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Pick QA_Item_GST12 (M.R.P 120)
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12 (M.R.P 120)' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('5', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  // Qty 5
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // 600.00 above the 500 limit
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"600.00")]');
  await app.press('F10');
  await app.sleep(1.5);
  // F10 Save: bill 600 > limit 500
  await app.press('F10');
  // Follow Strictly: alert
  await app.waitText('CREDIT LIMIT EXCEED');
  await app.screenshot('TC_CMAS_024_strict');
  // Ok on the alert
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Follow Strictly: not saved
  await app.assertNotVisible('xpath=//*[normalize-space()="Select Format"]');
  // 600.00 above the 500 limit
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"600.00")]');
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
    await app.press('Alt+n');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.clickText('Basic Setting', { insideModal: true });
    // Put the panel back
    await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask');
    await app.press('Escape');
    await app.sleep(3);
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
