// TC_PUR_045: Debit-note list search by voucher number
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md DNV-02 (KB careportal_enriched_v5.csv#532ac5b1 (list fields and search by voucher no.))
//   - Group: J14b Debit note voucher (Accounting Transactions > Debit Note)
// Expected:
//   - List shows columns date, voucher no., party, inst. type, amount; searching a voucher no. finds it
// Destructive: yes
// spec-hash: 9f951e5bf7fab797
import { test, expect } from '../../lib/fixtures';

test('Debit-note list search by voucher number → in QA Mobile Trade → pick QA_Supplier → save → List shows columns date, voucher no., party, inst. type, amount; sear…', { tag: ['@TC_PUR_045', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_045', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  // The list opens first
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Account list opens for line 1 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // Dr QA_Supplier
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="QA_Supplier"]');
  // Debit amount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  // Debit 145 (distinct amount)
  await app.fill('#txt-drAmount-0', '145', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '145');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  // Bill Adjustment window opens for the supplier's Dr line (open bills of QA_Supplier listed)
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Save without picking a bill
  await app.press('F10');
  await app.sleep(2);
  // Confirm: amount will be transferred into Advance
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save the Advance reference
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('Enter');
  // Account list for line 2 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
  await app.sleep(2.5);
  // Cr Purchase
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID" and normalize-space(.)="Purchase"]');
  // Line 2 is Cr 145.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"145.00")]');
  // Save
  await app.press('F10');
  // Saved - print popup
  await app.waitText('Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next account list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next empty voucher
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  // The list opens first
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Account list opens for line 1 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // Dr QA_Supplier
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="QA_Supplier"]');
  // Debit amount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  // Debit 146 (distinct amount)
  await app.fill('#txt-drAmount-0', '146', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '146');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  // Bill Adjustment window opens for the supplier's Dr line (open bills of QA_Supplier listed)
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Save without picking a bill
  await app.press('F10');
  await app.sleep(2);
  // Confirm: amount will be transferred into Advance
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save the Advance reference
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('Enter');
  // Account list for line 2 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
  await app.sleep(2.5);
  // Cr Purchase
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID" and normalize-space(.)="Purchase"]');
  // Line 2 is Cr 146.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"146.00")]');
  // Save
  await app.press('F10');
  // Saved - print popup
  await app.waitText('Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next account list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next empty voucher
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Debit Note list again
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(2);
  // Column Date
  await app.waitText('Date');
  // Column Voucher No
  await app.waitText('Voucher No');
  // Column Party Name
  await app.waitText('Party Name');
  // Column Inst. Type
  await app.waitText('Inst. Type');
  // Column Amount
  await app.waitText('Amount');
  // Voucher no. of the 146.00 debit note
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"146.00")]]//div[@col-id="voucherNo"]', 'dn');
  // Voucher no. of the 145.00 debit note
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"145.00")]]//div[@col-id="voucherNo"]', 'dn1');
  // Focus the other (145.00) row first
  await app.click('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"145.00")]]//div[@col-id="tmp_ledgername"]');
  await app.sleep(1);
  // Search box
  await app.click('input[placeholder="Search here.."]');
  // Search by the 146.00 voucher's number
  await app.fill('input[placeholder="Search here.."]', '{ctx.dn}');
  await app.sleep(3);
  // The search finds voucher {ctx.dn} (146.00): its row is selected
  await app.assertVisible('xpath=//div[@role="row" and (contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected"))][.//div[@col-id="voucherNo" and normalize-space(.)="{ctx.dn}"]][.//div[@col-id="tmp_amount" and contains(.,"146.00")]]');
  await app.screenshot('TC_PUR_045');
  await app.press('Control+a', { target: 'input[placeholder="Search here.."]' });
  // A voucher no. that does not exist
  await app.fill('input[placeholder="Search here.."]', '9999999');
  await app.sleep(3);
  // 'Not Found!' message
  await app.waitText('9999999 Not Found');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    // Clean-up: Debit Note list
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
    await app.waitText('Debit Note Voucher List');
    await app.sleep(3);
    // Focus the test voucher row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"146.00")]])[1]//div[@col-id="tmp_ledgername"]');
    await app.sleep(1);
    // Focused row is the test voucher
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]]//div[@col-id="tmp_amount" and contains(.,"146.00")]');
    // Open the voucher
    await app.press('Enter');
    await app.sleep(4);
    // The voucher view is open
    await app.assertVisible('role=button:F3 Modify');
    // Delete
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.waitText('Debit Note Voucher List');
    await app.sleep(2);
    // Test voucher gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"146.00")]]');
    await app.waitText('Debit Note Voucher List');
    await app.sleep(3);
    // Focus the test voucher row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"145.00")]])[1]//div[@col-id="tmp_ledgername"]');
    await app.sleep(1);
    // Focused row is the test voucher
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]]//div[@col-id="tmp_amount" and contains(.,"145.00")]');
    // Open the voucher
    await app.press('Enter');
    await app.sleep(4);
    // The voucher view is open
    await app.assertVisible('role=button:F3 Modify');
    // Delete
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.waitText('Debit Note Voucher List');
    await app.sleep(2);
    // Test voucher gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"145.00")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
