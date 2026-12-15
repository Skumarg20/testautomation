// TC_CSAL_074: Party with Cr balance gets limit + balance as available credit
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, credit-limit, boundary, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: QA_Credit limit 500, Follow Strictly, Cr balance (advance) 200
//   - Manual steps: bill of 700
//   - KB: sales-purchase/11 CALC-PO-07 (Cr balance: available = limit + balance)
// Expected:
//   - 700 is allowed; 700.01 is blocked
// Destructive: yes
// spec-hash: 60a01f39304cd050
import { test, expect } from '../../lib/fixtures';

test('Party with Cr balance gets limit + balance as available credit → in QA Computer Hardware → save → pick QA_Item_GST12 → 700 is allowed; 700.01 is blocked', { tag: ['@TC_CSAL_074', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_074', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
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
  // Advance 200
  await app.fill('#txtOpeningBalance', '200');
  // Cr balance (advance)
  await app.select('#ddlIsDebitCredit', 'Cr', { note: 'Cr balance (advance)' });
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
  // Credit Limit 500
  await app.fill('#txtCreditLimit', '500', { insideModal: true });
  await app.select('#ddlCreditLimitAction', 'Follow Strictly');
  // Save the limit
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true });
  await app.sleep(2);
  // Save the party: opening bill window opens
  await app.press('F10');
  await app.waitText('Bill Value Total');
  await app.sleep(1);
  // Save the opening row (200 Cr)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Save the party
  await app.click('#btn-Save');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', '{ctx.pty}', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="{ctx.pty}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Party balance 200.000 Cr (available = 500 + 200 = 700)
  await app.assertVisible('xpath=//*[contains(normalize-space(text()),"200.000 Cr")]', { note: 'Party balance 200.000 Cr (available = 500 + 200 = 700)' });
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 700.01: bill 700.01 (0.01 over the available 700)
  await app.fill('#txt-salePurchaseRate-0', '700.01', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 700.010
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"700.010")]');
  // Save attempt 700.01
  await app.press('F10');
  // Credit-limit alert
  await app.waitText('CREDIT LIMIT EXCEED');
  await app.screenshot('TC_CSAL_074_over');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  // 700.01 not saved
  await app.assertNotVisible('xpath=//*[normalize-space()="Select Format"]');
  // Still the same unsaved bill
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.bn}');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 700: bill = available 700
  await app.fill('#txt-salePurchaseRate-0', '700', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"700.000")]');
  // Save attempt 700.00
  await app.press('F10');
  await app.sleep(3);
  // No credit-limit block at 700.00
  await app.assertNotVisible('xpath=//*[normalize-space()="CREDIT LIMIT EXCEED"]');
  // Bill saved (print window)
  await app.waitText('Select Format');
  await app.screenshot('TC_CSAL_074');
  await app.cleanup(async () => {
    // Close a print popup, if shown
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: leave the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close button of the bill
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
