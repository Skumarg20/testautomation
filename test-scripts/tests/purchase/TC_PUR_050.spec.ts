// TC_PUR_050: Debit note with a real supplier: Dr supplier, Cr purchase-return or other ledger; supplier balance changes by the amount
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, unverified, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md DNV-07 (KB #77f8e1ed (raised against a party for returned goods); direction UNVERIFIED)
//   - Group: J14b Debit note voucher (Accounting Transactions > Debit Note)
//   - Data: the steps save a Debit Note voucher Dr QA_Supplier / Cr Purchase 163.00 and delete it at the end
// Expected:
//   - Supplier balance falls (payable reduced) by the voucher amount; value direction is standard accounting, not stated in the KB. Dr/Cr side per the app UNVERIFIED. Q9
// Destructive: yes
// spec-hash: 87ab68d878af775b
import { test, expect } from '../../lib/fixtures';

test('Debit note with a real supplier: Dr supplier, Cr purchase-return or other ledge… → in QA Automobile → pick QA_Supplier → save → Supplier balance falls (payable reduced) by the voucher amount; value…', { tag: ['@TC_PUR_050', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_050', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P): its supplier list shows balances
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // QA_Supplier balance before (Cr = payable)
  await app.readValue('xpath=(//ngb-modal-window)[last()]//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0"]', 'b', { note: 'QA_Supplier balance before (Cr = payable)' });
  await app.press('Escape');
  await app.sleep(1.5);
  // Esc: close the open form
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Esc: close the open form
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Close the party list of the new blank form
  await app.press('Escape');
  await app.sleep(1.5);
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
  // Debit 163 (distinct amount)
  await app.fill('#txt-drAmount-0', '163', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '163');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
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
  // Line 2 is Cr 163.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"163.00")]');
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
  // Listed with date, voucher no., party QA_Supplier, amount 163.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"163.00")]]//div[@col-id="entryDate" and normalize-space(.)="{today}"]');
  // Voucher no.
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"163.00")]])[1]//div[@col-id="voucherNo"]', 'dn');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P): its supplier list shows balances
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // Supplier payable fell by 163 (Dr supplier in the debit note)
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0" and contains(translate(.,",",""),translate("{ctx.b-163}",",",""))]');
  await app.screenshot('TC_PUR_050_bal');
  await app.press('Escape');
  await app.sleep(1.5);
  // Esc: close the open form
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Esc: close the open form
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Close the party list of the new blank form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of the new blank form
    await app.press('Escape');
    await app.sleep(1.5);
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
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"163.00")]])[1]//div[@col-id="tmp_ledgername"]');
    await app.sleep(1);
    // Focused row is the test voucher
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]]//div[@col-id="tmp_amount" and contains(.,"163.00")]');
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
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"163.00")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
