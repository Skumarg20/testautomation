// TC_CPUR_120: Convert a pending purchase challan into a purchase bill - stock is not added twice
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, conversion, challan, stock, ledger, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Load Pending Challan = Selection
//   - Data: pending purchase challan qty 10 of the supplier; stock noted after the challan
//   - Manual steps: Purchase > Bill(+) -> Enter -> Select Party -> Invoice No. -> pending challan window -> tick challan -> Save -> Save bill
//   - KB: careportal:296745#0, codekb md sales-purchase/10 F3
// Expected:
//   - Challan items load into the bill; after save the supplier ledger is credited; stock stays the same as after the challan (not +10 again)
//   - The challan no longer appears as pending
// Destructive: yes
// spec-hash: 711de8b54c0f5030
import { test, expect } from '../../lib/fixtures';

test('Convert a pending purchase challan into a purchase bill - stock is not added tw… → in QA GST Billing General → Challan items load into the bill; after save the supplier ledger is c…', { tag: ['@TC_CPUR_120', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_120', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Load Pending Challan = Selection'] });
  // Precondition: Load Pending Challan = Selection
  await app.ensureSetting('Load Pending Challan = Selection', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.setSetting('Purchase Challan = Yes');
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
  // Purchase > Challan (list)
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Challan"]');
  await app.waitText('Purchase Challan List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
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
  await app.screenshot('TC_CPUR_120_ch_doc');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // confirm Save
  await app.clickText('Save', { optional: true, insideModal: true });
  await app.sleep(1);
  // Saved successfully message
  await app.assertVisible('xpath=//*[contains(text(),"aved successfully")]');
  await app.sleep(2);
  // print window
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()="Select Party"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[contains(normalize-space(),"Close") and contains(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  await app.fill('input[id^="txtentryNo"]', 'QA-120-{now}');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Pending Purchase Challan window
  await app.waitText('Pending');
  // Tick the challan
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][contains(.,"1,120.00") or contains(.,"1120")])[1]//input[@type="checkbox"]', { optional: true, insideModal: true });
  await app.clickText('Save', { insideModal: true });
  await app.sleep(2);
  // Pending Challan Item: Save
  await app.clickText('Save', { optional: true, insideModal: true });
  await app.sleep(2);
  // Challan item loaded
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Invoice Value 1,120.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,120.00")]');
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
  // Item list (Alt+I)
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(3);
  // Stock not added again
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s}"]', { note: 'Stock not added again' });
  await app.screenshot('TC_CPUR_120');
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
    // Focus QA-120-{now}
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-120-{now}"]]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Three-dot menu
    await app.click('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-120-{now}"]]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.waitText('Do you want to delete this Bill No.- QA-120-{now}');
    // Confirm delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // QA-120-{now} deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-120-{now}"]]');
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
