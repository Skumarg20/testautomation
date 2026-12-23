// TC_ACC_034: Create debit note with balanced Dr and Cr entries
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md DN-001
//   - Group: accounting / debit-note (6)
//   - Active: yes
// Destructive: yes
// spec-hash: 4058ccc727681675
// Corrected 11-Dec-2026 (QA review remark in 'accounting test cases11_12.xlsx'): a debit note is made on a party ledger, so line 1 uses QA_Supplier instead of Cash Account.
import { test, expect } from '../../lib/fixtures';

test('Create debit note with balanced Dr and Cr entries → in QA Chemist → pick party QA_Supplier → save', { tag: ['@TC_ACC_034', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_034', createsData: true });
  await app.useCompany('QA Chemist');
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
  // Account list opens for line 1
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // Line 1: QA_Supplier
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 1 account is QA_Supplier
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="QA_Supplier"]');
  // DR amount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  // DR 500
  await app.fill('#txt-drAmount-0', '500', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '500');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  // QA_Supplier is a bill-by-bill party: the Bill Adjustment window opens with the amount on an Advance row; Enter accepts it
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  // Reference Type = Advance: once an earlier note left an open advance on this party the window opens on 'Agst Ref' and Enter would tick that old bill (11-Dec-2026, seen live: AD0001 from TC_ACC_029)
  await app.select('xpath=(//ngb-modal-window)[last()]//select[option[normalize-space()="Advance"]]', 'Advance', { ifText: 'Bill Adjustment' });
  await app.sleep(2);
  await app.press('Enter', { ifText: 'Bill Adjustment' });
  await app.sleep(2);
  // The Bill Adjustment window is slow (9-14 s) and sometimes stays open after Enter; then its own F10 Save closes it (11-Dec-2026, seen live)
  await app.sleep(3);
  await app.press('F10', { ifText: 'Bill Adjustment' });
  await app.sleep(2);
  // After the Bill Adjustment window the account list for line 2 can open by itself; Enter only when it has not (seen live 11-Dec-2026)
  await app.waitText('Ledger Master', { optional: true, timeoutMs: 10000 });
  await app.press('Enter', { unlessText: 'Ledger Master' });
  // Account list for line 2
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Additional Charges On Free Items', { insideModal: true });
  await app.sleep(2.5);
  // Line 2: Additional Charges On Free Items
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Additional Charges On Free Items"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 2 account is Additional Charges On Free Items
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="Additional Charges On Free Items"]');
  // Line 2 balances: CR 500.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"500.00")]');
  // Narration
  await app.fill('textarea#remark', 'Test debit note balanced', { optional: true });
  // Save (End/F10)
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
  // Listed today with amount 500.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]]');
  // Voucher No.
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]])[1]//div[@col-id="voucherNo"]', 'vno');
  await app.screenshot('TC_ACC_034_list');
  await app.cleanup(async () => {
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
    // Focus the test voucher row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]])[1]//div[@col-id="entryDate"]');
    await app.sleep(1);
    // Open the voucher
    await app.press('Enter');
    await app.sleep(4);
    // The voucher view is open
    await app.assertVisible('role=button:F3 Modify');
    // Both ledgers on the voucher
    await app.assertText('QA_Supplier');
    await app.assertText('Additional Charges On Free Items');
    // Delete
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.waitText('Debit Note Voucher List');
    await app.sleep(2);
    // Test voucher gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="{ctx.vno}"]]');
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
