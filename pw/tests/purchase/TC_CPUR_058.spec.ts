// TC_CPUR_058: Manual round off 0.53 added through Additional Details
// Source YAML: testcases/trades/common_purchase_stock.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, calculation, roundoff, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: purchase bill total 1,063.47 -> Tab -> Additional Details -> Spacebar on blank row -> Round Off -> 0.53 -> Save
//   - KB: careportal:308752#0
// Expected:
//   - Round Off row 0.53 is added and the bill value becomes 1,064.00
// Destructive: yes
// spec-hash: b00131d4e2343cbf
import { test, expect } from '../../lib/fixtures';

test('Manual round off 0.53 added through Additional Details → in QA GST Billing General → set Round off Required in Purchase? = No → save → Round Off row 0.53 is added and the bill value becomes 1,064.00', { tag: ['@TC_CPUR_058', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_058', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // keep paise
  await app.setSetting('Round off Required in Purchase? = No');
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
  // Invoice No. QA-058-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-058-{now}');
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
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '949.53', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 1,063.47
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,063.47")]');
  // Additional Details: empty line
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[1]');
  await app.sleep(1);
  await app.press('Space', { target: '#txt-ledgerLinkID-2' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Round Off', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Round Off"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-amount-2' });
  await app.fill('#txt-amount-2', '0.53');
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(2);
  // Invoice Value 1,064.00 after round off 0.53
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,064.00")]');
  await app.screenshot('TC_CPUR_058');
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
  // Bill QA-058-{now} listed with 1,064.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-058-{now}"]][contains(.,"1,064.00")]');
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
    // Focus QA-058-{now}
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-058-{now}"]]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Three-dot menu
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-058-{now}"]]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.waitText('Do you want to delete this Bill No.- QA-058-{now}');
    // Confirm delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // QA-058-{now} deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-058-{now}"]]');
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
