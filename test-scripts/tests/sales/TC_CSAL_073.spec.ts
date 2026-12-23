// TC_CSAL_073: Credit limit boundary - bill exactly equal to available limit is allowed
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, credit-limit, boundary, app_defect
// Preconditions:
//   - Data: QA_Credit limit 500, Follow Strictly, Dr balance 200 (available 300)
//   - Manual steps: bill of 300.00, then a second attempt of 300.01
//   - KB: sales-purchase/11 CALC-PO-07 (breach when available < invoice; available = limit - balance for Dr)
//   - Data: the steps create a new QA_ party each run ({{party_name}}: opening 200 Dr bill-by-bill, Credit Limit 500 INR, Follow Strictly); bills of 3 x QA_Item_GST12
//   - Round off Required in Sale? = Auto, so the over-limit try is 300.60 (not 300.01)
// Expected:
//   - 300.00 saves; 300.01 is blocked
// Known issue: yes
// Destructive: yes
// spec-hash: 6e4c5e4b4692fbc0
import { test, expect } from '../../lib/fixtures';

test('Credit limit boundary - bill exactly equal to available limit is allowed → in QA Computer Hardware → save → pick QA_Item_GST12 → 00 saves; 300.01 is blocked', { tag: ['@TC_CSAL_073', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_073', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware');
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
  // New QA_ party, unique per run
  await app.fill('#txtlegername', '{{party_name}}');
  await app.readValue('#txtlegername', 'pty');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#txtOpeningBalance');
  await app.press('Control+a');
  // Opening balance 200
  await app.fill('#txtOpeningBalance', '200', { note: 'Opening balance 200' });
  // Dr
  await app.select('#ddlIsDebitCredit', 'Dr');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Others tab
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.sleep(1.5);
  // Credit Limit > + Add Details
  await app.click('xpath=//label[normalize-space()="Credit Limit"]/following::button[1]');
  await app.waitText('Credit Limit Action');
  await app.sleep(1);
  await app.click('#txtCreditLimit', { insideModal: true });
  await app.press('Control+a');
  // Credit Limit INR 500
  await app.fill('#txtCreditLimit', '500', { insideModal: true });
  // Credit Limit Action: Follow Strictly
  await app.select('#ddlCreditLimitAction', 'Follow Strictly');
  // Save the limit
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(2);
  // Save the party: the Opening Balance (bill by bill) window opens
  await app.press('F10', { note: 'Save the party: the Opening Balance (bill by bill) window opens' });
  await app.waitText('Bill Value Total');
  await app.sleep(1);
  // Save the opening bill row (200 Dr)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Save the party
  await app.click('#btn-Save');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Search the new party
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', '{ctx.pty}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="{ctx.pty}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Party balance 200.000 Dr (available limit 300)
  await app.assertVisible('xpath=//*[contains(normalize-space(text()),"200.000 Dr")]', { note: 'Party balance 200.000 Dr (available limit 300)' });
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 3
  await app.fill('#txt-quantity-0', '3', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100.20: bill 300.60 (above the available 300)
  await app.fill('#txt-salePurchaseRate-0', '100.2', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 300.600
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"300.600")]');
  // Save attempt 1
  await app.press('F10');
  // Credit Limit Alert
  await app.waitText('CREDIT LIMIT EXCEED');
  // Party Balance 500.60 (200 + 300.60) vs limit 500
  await app.assertText('500.60', { note: 'Party Balance 500.60 (200 + 300.60) vs limit 500' });
  await app.screenshot('TC_CSAL_073_over');
  // Ok on the Credit Limit Alert
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  // Follow Strictly: the over-limit bill is not saved
  await app.assertNotVisible('xpath=//*[normalize-space()="Select Format"]');
  // Still the same unsaved bill
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.bn}');
  // Rate cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100: bill 300.00 = available limit
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 300.000
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"300.000")]');
  // Save attempt 2
  await app.press('F10');
  await app.sleep(3);
  await app.screenshot('TC_CSAL_073');
  // Expected (KB CALC-PO-07: breach only when available < invoice): no alert for 300.00 = available 300 (app shows CREDIT LIMIT EXCEED, Party Balance 500.00, and does not save)
  await app.assertNotVisible('xpath=//*[normalize-space()="CREDIT LIMIT EXCEED"]', { note: 'Expected (KB CALC-PO-07: breach only when available < invoice): no alert for 300.00 = available 300 (app shows CREDIT LIMIT EXCEED, Party Balance 500.00, and does not save)' });
  // Bill saved (print window)
  await app.waitText('Select Format');
  await app.cleanup(async () => {
    // Ok on an alert, if shown
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { optional: true, insideModal: true });
    await app.sleep(2);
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
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
