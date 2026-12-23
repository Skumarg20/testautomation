// TC_COTH_197: Daily flow 26: bills of company A are not visible after switching to company B
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: CORE
// Tags: trade:all, e2e, security, hand-written, not-run-yet
// Preconditions:
//   - Data: flows done in company A; second company B on the same login
//   - Manual steps: switch to B -> Sale list, Stock Summary, Online Store orders, Staff Register
//   - Checked: bills and the party; stock, online orders and staff of A are not checked (no unique QA stock / online order / staff in A to look for)
// Expected:
//   - None of company A's bills, stock, online orders or staff appear in B
// Sources: TC_CACC_100 (QA Billing General: Create Ledger from Select Party F2, sale bill, save), TC_COTH_176 (ledger list search), screens.json shortcut sale_list Alt+M
import { test, expect } from '../../lib/fixtures';

test('Bills of company A not visible in B → QA Billing General: new party QA_E197_{now} + sale bill 3 x 100 = 300 → Sale list of A shows it → switch to QA GST Billing General → Sale list and Ledger list do not show QA_E197_{now}', { tag: ['@TC_COTH_197', '@p1', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_197', createsData: true });
  await app.useCompany('QA Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // New sale bill (Ask Party = Don't Ask in this company)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Create/F2 in the Select Party window
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in the Select Party window' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_E197_{now}', { insideModal: true });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true });
  await app.press('F10', { target: '#txtMobile' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_E197_{now}', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#SearchBox', note: 'Select the new party' });
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_E197_{now}');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill = 3 x 100 = 300.00 (non-GST company)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"300.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Company A: Sale list shows the bill of QA_E197_{now}
  await app.press('Alt+M');
  await app.waitText('Sale Bill List');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[contains(normalize-space(),"QA_E197_{now}")]][.//div[contains(.,"300.00")]]');
  await app.press('Alt+H');
  await app.sleep(2);
  // Company B
  await app.useCompany('QA GST Billing General', { noBaseline: true });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.press('Alt+M');
  await app.waitText('Sale Bill List');
  await app.sleep(3);
  // A's bill is not in B's Sale list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[contains(normalize-space(),"QA_E197_{now}")]]');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_E197_{now}');
  await app.sleep(3);
  // A's party is not in B's ledger list
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="LedgerName"][normalize-space()="QA_E197_{now}"]');
  await app.screenshot('TC_COTH_197');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
