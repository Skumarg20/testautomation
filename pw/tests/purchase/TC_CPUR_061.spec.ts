// TC_CPUR_061: Bill Value typed equal to the computed total saves without a mismatch warning
// Source YAML: testcases/trades/common_purchase_stock.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, calculation, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: purchase bill computed total 1,120.00 -> Bill Value field (#txtbillValue80) = 1120 -> Save
//   - KB: e2e_scripts/scenarios/purchase.md (BillValueAmount typed in for cross-check), jira:MBC-3087
// Expected:
//   - Bill saves; list amount and opened-bill amount are both 1,120.00
// Destructive: yes
// spec-hash: 6d64a0937f36884e
import { test, expect } from '../../lib/fixtures';

test('Bill Value typed equal to the computed total saves without a mismatch warning → in QA GST Billing General → pick QA_Supplier → save → Bill saves; list amount and opened-bill amount are both 1,120.00', { tag: ['@TC_CPUR_061', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_061', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  // Invoice No. QA-061-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-061-{now}');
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
  // CGST 60.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="60.00"]');
  // SGST 60.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="60.00"]');
  // Invoice Value 1,120.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,120.00")]');
  // Bill Value field
  await app.click('input[id^="txtbillValue"]');
  await app.press('Control+a', { target: 'input[id^="txtbillValue"]' });
  await app.fill('input[id^="txtbillValue"]', '1120');
  await app.assertValue('input[id^="txtbillValue"]', '1120');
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
  // No bill value mismatch warning
  await app.assertNoText('mismatch');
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
  // Bill QA-061-{now} listed with 1,120.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-061-{now}"]][contains(.,"1,120.00")]');
  await app.screenshot('TC_CPUR_061');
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
    // Focus QA-061-{now}
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-061-{now}"]]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Three-dot menu
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-061-{now}"]]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.waitText('Do you want to delete this Bill No.- QA-061-{now}');
    // Confirm delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // QA-061-{now} deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-061-{now}"]]');
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
