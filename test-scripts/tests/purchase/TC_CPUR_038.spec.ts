// TC_CPUR_038: Setting bill discount % back to 0 while modifying a purchase bill clears the discount amount
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, discount, edit, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: purchase bill saved with bill discount 5%
//   - Manual steps: open for modify -> Bill Discount % = 0 -> Save
//   - KB: support:MB-36489, jira:MBC-16037
// Expected:
//   - Bill discount amount becomes 0.00 and totals are recalculated
// Destructive: yes
// spec-hash: d3bd04deafe22321
import { test, expect } from '../../lib/fixtures';

test('Setting bill discount % back to 0 while modifying a purchase bill clears the di… → in QA GST Billing General → pick QA_Supplier → save → Bill discount amount becomes 0.00 and totals are recalculated', { tag: ['@TC_CPUR_038', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_038', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-CP038
  await app.fill('input[id^="txtentryNo"]', 'QA-CP038');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true });
  await app.sleep(1.5);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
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
  await app.press('Enter');
  await app.sleep(2);
  // Bill Discount % (guessed id)
  await app.click('xpath=//input[contains(@id,"BillDiscount") or contains(@formcontrolname,"BillDisc") or contains(@formcontrolname,"billDisc")][1]');
  await app.press('Control+a');
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1.5);
  // With 5% bill discount: 950 + 12% = 1,064.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,064.00")]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10 (first stops on Bill Value)
  await app.press('F10');
  await app.sleep(3);
  // Bill Adjustment: Save (when shown)
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Saved; a new purchase bill opens
  await app.waitText('Select Party');
  await app.sleep(2);
  // Close the supplier list of the new bill
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list
  await app.click('xpath=//a[starts-with(@id,"menu-3-0-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Bill listed
  await app.waitText('QA-CP038');
  // Modify (pencil)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-CP038"]])[1]//button[contains(@class,"edit")]');
  await app.sleep(5);
  // The bill is open for modify
  await app.assertValue('input[id^="txtentryNo"]', 'QA-CP038');
  await app.click('xpath=//input[contains(@id,"BillDiscount") or contains(@formcontrolname,"BillDisc") or contains(@formcontrolname,"billDisc")][1]');
  await app.press('Control+a');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // Discount cleared: Invoice Value 1,120.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,120.00")]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Second F10 (first stops on Bill Value)
  await app.press('F10');
  await app.sleep(3);
  // Bill Adjustment: Save (when shown)
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Leave the bill
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list
  await app.click('xpath=//a[starts-with(@id,"menu-3-0-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // List amount 1,120.00
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-CP038"]])[1][contains(.,"1,120.00")]');
  // Bill listed
  await app.waitText('QA-CP038');
  // Modify (pencil)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-CP038"]])[1]//button[contains(@class,"edit")]');
  await app.sleep(5);
  // The bill is open for modify
  await app.assertValue('input[id^="txtentryNo"]', 'QA-CP038');
  // Re-opened: 1,120.00, discount 0
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"1,120.00")]');
  await app.screenshot('TC_CPUR_038');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('role=button:Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: Sale (folds Purchase)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Side menu: Purchase
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Purchase > Bill list
    await app.click('xpath=//a[starts-with(@id,"menu-3-0-") and @title="Bill"]');
    await app.waitText('Purchase Bill List');
    await app.sleep(3);
    // Focus the test row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-CP038"]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // Focused row is the test bill
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")]//div[@col-id="partyBillNo" and normalize-space(.)="QA-CP038"]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-CP038"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    // Delete the test bill
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.waitText('Do you want to delete this Bill No.- QA-CP038');
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // Test bill gone
    await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA-CP038"]');
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
