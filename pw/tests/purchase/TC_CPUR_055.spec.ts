// TC_CPUR_055: Freight entered as 10% in Additional Details is calculated on the bill
// Source YAML: testcases/trades/common_purchase_stock.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, calculation, charges, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Cursor wait on Additional Ledgers in Billing = Wait on Tab
//   - Manual steps: purchase bill goods value 1,000 -> Tab -> Spacebar -> Freight - Inward -> Enter -> 10% -> Save
//   - Open question: re-checked KB - careportal:296616 / 303336 show that a % can be typed but not the base (goods value or value after tax).
//   - KB: careportal:296616#1 (mention the amount or percentage of the expense, e.g. 10%)
// Expected:
//   - Freight row shows 100.00 (10% of 1,000 goods value) and the bill value rises by 100
// Destructive: yes
// spec-hash: 6109164ee9d0e8fd
import { test, expect } from '../../lib/fixtures';

test('Freight entered as 10% in Additional Details is calculated on the bill → in QA GST Billing General → pick QA_Supplier → save → Freight row shows 100.00 (10% of 1,000 goods value) and the bill valu…', { tag: ['@TC_CPUR_055', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_055', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Cursor wait on Additional Ledgers in Billing = Wait on Tab'] });
  // Precondition: Cursor wait on Additional Ledgers in Billing = Wait on Tab
  await app.ensureSetting('Cursor wait on Additional Ledgers in Billing = Wait on Tab', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-055-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-055-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // past Invoice Date
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.sleep(1);
  // Item list
  await app.press('Space');
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(2);
  // Additional Details: empty line
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[1]');
  await app.sleep(1);
  await app.press('Space', { target: '#txt-ledgerLinkID-2' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-percentage-2' });
  // 10%
  await app.fill('#txt-percentage-2', '10');
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.sleep(2);
  // Freight 10% of 1,000 = 100.00
  await app.assertValue('#txt-amount-2', '100.00');
  // Invoice value 1,220.00 (1,120 + 100 freight)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,220.00")]');
  await app.screenshot('TC_CPUR_055');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // second F10 (first stops on Bill Value)
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Bill Adjustment: Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Transport Detail")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close the supplier list
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Bill QA-055-{now} listed with 1,220.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-055-{now}"]][contains(.,"1,220.00")]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: Sale (folds Purchase)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Side menu: Purchase
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Purchase > Bill (list)
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
    await app.waitText('Purchase Bill List');
    await app.sleep(3);
    // Focus QA-055-{now}
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-055-{now}"]]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Three-dot menu
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-055-{now}"]]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.waitText('Do you want to delete this Bill No.- QA-055-{now}');
    // Confirm delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // QA-055-{now} deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-055-{now}"]]');
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
