// TC_PUR_069: Invoice No. (entryNo) and Invoice Date saved as entered
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-05 (UNVERIFIED)
//   - Data: QA_Supplier, QA_Item_Rate0. The steps save purchase QA-P069 (1 x QA_Item_Rate0 at 6.90, bill 7.00 after round-off) and delete it at the end (always steps; the row is focused and checked, and the delete confirmation names QA-P069)
// Expected:
//   - Round trip
// Destructive: yes
// spec-hash: a960123f2ee85348
import { test, expect } from '../../lib/fixtures';

test('Invoice No. (entryNo) and Invoice Date saved as entered → in QA Automobile → pick QA_Supplier → pick QA_Item_Rate0 → save → Round trip', { tag: ['@TC_PUR_069', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_069', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  // The supplier list opens first
  await app.waitText('Select Party');
  await app.sleep(2);
  // Close the supplier list
  await app.press('Escape');
  await app.sleep(2);
  // Cursor on the bill (entry) date
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  // Current date shown (today, inside the current financial year)
  await app.assertValue('input[id^="txtbillDate"]', '{today}');
  // Enter on the bill date
  await app.press('Enter');
  // Focus goes to the party (supplier list opens)
  await app.waitText('Select Party');
  // Party search box in the list
  await app.assertVisible('xpath=//ngb-modal-window//input[@id="SearchBox"]');
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-P069
  await app.fill('input[id^="txtentryNo"]', 'QA-P069');
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  await app.press('Control+a', { target: 'input[id^="txtisInvoiceDate"]' });
  // Invoice date yesterday
  await app.fill('input[id^="txtisInvoiceDate"]', '{today-1}');
  await app.sleep(0.5);
  await app.assertValue('input[id^="txtisInvoiceDate"]', '{today-1}');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_Rate0', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_Rate0")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 6.90 (distinct amount)
  await app.fill('#txt-salePurchaseRate-0', '6.9', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Save
  await app.press('F10');
  await app.sleep(2);
  // Save (second F10, the first stops on Bill Value)
  await app.press('F10');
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
  // The bill is listed with Invoice No. QA-P069
  await app.waitText('QA-P069');
  // Modify (pencil)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-P069"]])[1]//button[contains(@class,"edit")]');
  await app.sleep(5);
  // Invoice No. as entered
  await app.assertValue('input[id^="txtentryNo"]', 'QA-P069');
  // Invoice Date as entered (yesterday)
  await app.assertValue('input[id^="txtisInvoiceDate"]', '{today-1}');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  await app.screenshot('TC_PUR_069_modify');
  await app.cleanup(async () => {
    // Leave the bill without changes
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
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Clean-up: Purchase > Bill list
    await app.click('xpath=//a[starts-with(@id,"menu-3-0-") and @title="Bill"]');
    await app.waitText('Purchase Bill List');
    await app.sleep(3);
    // Focus the QA-P069 row (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-P069"]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // The focused row is the test bill
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")]//div[@col-id="partyBillNo" and normalize-space(.)="QA-P069"]');
    // Row menu of QA-P069
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-P069"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    // Delete the test bill
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    // The confirmation names the test bill
    await app.waitText('Do you want to delete this Bill No.- QA-P069');
    // Confirm delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // Test bill gone
    await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA-P069"]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
