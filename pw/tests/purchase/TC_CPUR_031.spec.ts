// TC_CPUR_031: Free quantity in a purchase adds to stock but not to the amount
// Source YAML: testcases/trades/common_purchase_stock.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, stock, calculation, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Free Quantity Required in Purchase = Yes
//   - Manual steps: Create purchase bill -> item qty 10 free 2 rate 50 -> Save -> check stock
//   - KB: e2e_scripts/scenarios/purchase-return-debit-note.md (stock moves by qty + free), registry setting 189
// Expected:
//   - Line amount = 10 x 50 = 500.00 (free not charged)
//   - Item stock rises by 12
// Destructive: yes
// spec-hash: 9db979f70a7e6290
import { test, expect } from '../../lib/fixtures';

test('Free quantity in a purchase adds to stock but not to the amount → in QA GST Billing General → set Free Quantity Required in Purchase = Yes → save → Line amount = 10 x 50 = 500.00 (free not charged)', { tag: ['@TC_CPUR_031', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_031', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Free Quantity Required in Purchase = Yes'] });
  // Precondition: Free Quantity Required in Purchase = Yes
  await app.ensureSetting('Free Quantity Required in Purchase = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.setSetting('Free Quantity Required in Purchase = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Stock of QA_Item_GST12
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's', { note: 'Stock of QA_Item_GST12' });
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
  // Invoice No. QA-031-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-031-{now}');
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
  await app.press('Control+a', { target: '#txt-free-0' });
  await app.fill('#txt-free-0', '2', { insideModal: true });
  await app.assertValue('#txt-free-0', '2');
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '50', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(2);
  // CGST 30.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="30.00"]');
  // SGST 30.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="30.00"]');
  // Invoice Value 560.00 (free not charged)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"560.00")]');
  await app.screenshot('TC_CPUR_031_bill');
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
  // Bill QA-031-{now} listed with 560.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-031-{now}"]][contains(.,"560.00")]');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Stock rises by 12 (10 + 2 free)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s+12}"]', { note: 'Stock rises by 12 (10 + 2 free)' });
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
    // Focus QA-031-{now}
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-031-{now}"]]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Three-dot menu
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-031-{now}"]]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.waitText('Do you want to delete this Bill No.- QA-031-{now}');
    // Confirm delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // QA-031-{now} deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-031-{now}"]]');
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
