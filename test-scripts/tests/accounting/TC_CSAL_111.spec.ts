// TC_CSAL_111: Sale return cannot be adjusted for more than its open balance (MBC-17560)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, sale-return, payment, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: bill 1000 with MOP 300; return 400 with 100 paid in its MOP
//   - Manual steps: adjust the return against the bill for 300
//   - KB: jira:MBC-17560 (showing -200)
// Expected:
//   - Adjustment is limited to the return's balance (300) and no negative balance appears
// Destructive: yes
// spec-hash: 61c640cb46d8e0c2
import { test, expect } from '../../lib/fixtures';

test('Sale return cannot be adjusted for more than its open balance (MBC-17560) → in QA Billing General → Adjustment is limited to the return\'s balance (300) and no negative b…', { tag: ['@TC_CSAL_111', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_111', createsData: true });
  await app.useCompany('QA Billing General');
  // MOP window on save
  await app.setSetting('Mode of Payment required in Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.readValue('[formcontrolname="entryNo"]', 'A');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Create/F2 in the Select Party window
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in the Select Party window' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  // New Bill-By-Bill customer for this case
  await app.fill('#txtlegername', 'QA_OA111_{today}', { insideModal: true });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  // Station Others
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  // Mobile (mandatory)
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true });
  // Save
  await app.press('F10', { target: '#txtMobile' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Close the (cleared) Create Ledger window
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_OA111_{today}', { insideModal: true });
  await app.sleep(2);
  // Select the new party
  await app.press('Enter', { target: 'input#SearchBox', note: 'Select the new party' });
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_OA111_{today}');
  await app.sleep(2);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  await app.clickText('Bill No.');
  await app.press('F10');
  // Mode Of Payment opens
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Cash 300
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '300', { insideModal: true });
  await app.press('Enter', { target: '.modal.show #txt-amount-0 >> nth=0' });
  await app.sleep(1);
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(2.5);
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Return
  await app.fill('input[placeholder="Type to search"]', 'Return', { insideModal: true });
  await app.sleep(2);
  // Open Sale / Return
  await app.click('xpath=//p[normalize-space()="Sale / Return"]', { insideModal: true });
  await app.waitText('Create/F2');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_OA111_{today}', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_OA111_{today}
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_OA111_{today}"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(4);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('4');
  await app.press('Enter');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
  // Refund 100 paid in MOP
  await app.fill('.modal.show #txt-amount-0 >> nth=0', '100', { insideModal: true });
  await app.press('Enter', { target: '.modal.show #txt-amount-0 >> nth=0' });
  await app.sleep(1);
  await app.click('role=button:SAVE', { insideModal: true });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  await app.press('F3', { optional: true });
  // Tick / untick Bill A
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.A}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amt. cell
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.A}"]]//div[contains(@col-id,"djust")]', { insideModal: true });
  await app.press('Control+a');
  await app.press('4');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // Adjustment cannot exceed the open 300
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"400.00")][1]');
  await app.assertNoText('-200');
  await app.screenshot('TC_CSAL_111');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put back (runner also restores)
    await app.setSetting('Mode of Payment required in Sale = No');
  });
});
