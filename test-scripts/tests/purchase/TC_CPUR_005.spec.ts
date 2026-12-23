// TC_CPUR_005: Same Invoice No. for a different supplier is accepted
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, positive, validation, passed
// Preconditions:
//   - Data: purchase bill QA1001 saved for supplier A; second QA_ supplier B
//   - Manual steps: Create purchase bill for supplier B with Invoice No. QA1001 -> add item -> Save
//   - KB: codekb md sales-purchase/17 (duplicates are checked per party with checkBillNo), MobileBillPurchaseRepository.billnovalidate (keyed on partyBillNo + ledgerlinkid)
//   - Data: the steps save purchase QA-C005 (1 x QA_Item_Rate0 at 6.90) for QA_Supplier and again for QA_Party_Debtor (used as the second supplier), then delete both at the end (always steps: each row focused and checked, the delete confirmation names QA-C005)
// Expected:
//   - No duplicate alert; bill saves because the duplicate check is per supplier
// Destructive: yes
// spec-hash: dda8c4619e7eab98
import { test, expect } from '../../lib/fixtures';

test('Same Invoice No. for a different supplier is accepted → in QA Automobile → pick QA_Supplier → pick QA_Item_Rate0 → save → No duplicate alert; bill saves because the duplicate check is per sup…', { tag: ['@TC_CPUR_005', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_005', verifiedOn: '2026-11-19', createsData: true });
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
  // Invoice No. QA-C005
  await app.fill('input[id^="txtentryNo"]', 'QA-C005');
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  await app.sleep(0.5);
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
  // First bill saved, no alert
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(text(),"already") or contains(text(),"Duplicate") or contains(text(),"duplicate") or contains(text(),"exist")]');
  // Search QA_Party_Debtor
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Invoice No. QA-C005
  await app.fill('input[id^="txtentryNo"]', 'QA-C005');
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Invoice Date
  await app.assertVisible('input[id^="txtisInvoiceDate"]:focus');
  await app.sleep(0.5);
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
  // QA_Party_Debtor has open bills: Bill Adjustment opens (no duplicate alert)
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Save the adjustment without picking bills
  await app.press('F10');
  // Confirmation: amount goes to New Ref
  await app.waitText('Amount will be transfered into New Ref');
  await app.clickText('Proceed', { insideModal: true });
  await app.sleep(3);
  // Save (New Ref)
  await app.press('F10');
  // Saved; a new purchase bill opens
  await app.waitText('Select Party');
  // No duplicate alert for the second supplier
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(text(),"already") or contains(text(),"Duplicate") or contains(text(),"duplicate") or contains(text(),"exist")]');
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
  // QA-C005 saved for QA_Supplier
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]]');
  // Same Invoice No. QA-C005 saved for QA_Party_Debtor
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]]');
  await app.screenshot('TC_CPUR_005_list');
  await app.cleanup(async () => {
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
    // Focus the QA-C005 row of QA_Supplier (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // The focused row is the test bill
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]]//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.waitText('Do you want to delete this Bill No.- QA-C005');
    // Confirm delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // Test bill of QA_Supplier gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]]');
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
    // Focus the QA-C005 row of QA_Party_Debtor (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]])[1]//div[@col-id="tmp_LedgerName"]');
    await app.sleep(1);
    // The focused row is the test bill
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]]//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]');
    // Row menu
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    // Delete
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.waitText('Do you want to delete this Bill No.- QA-C005');
    // Confirm delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // Test bill of QA_Party_Debtor gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="QA-C005"]][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Party_Debtor"]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
