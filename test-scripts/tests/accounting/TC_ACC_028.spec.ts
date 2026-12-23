// TC_ACC_028: Create credit note with balanced Cr and Dr entries
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md CN-001
//   - Group: accounting / credit-note (6)
//   - Active: yes
// Destructive: yes
// spec-hash: e92c6b6e5aed658f
// Corrected 11-Dec-2026 (QA review remark in 'accounting test cases11_12.xlsx'): a credit note is made on a party ledger, so line 1 uses QA_Party_Debtor instead of Cash Account.
import { test, expect } from '../../lib/fixtures';

test('Create credit note with balanced Cr and Dr entries → in QA Chemist → pick party QA_Party_Debtor → save', { tag: ['@TC_ACC_028', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_028', createsData: true });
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
  // Accounting Trans. > Credit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Credit Note"]');
  // The list opens first
  await app.waitText('Credit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Credit Note Voucher');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Account list opens for line 1
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Line 1: QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 1 account is QA_Party_Debtor
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="QA_Party_Debtor"]');
  // CR amount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-crAmount-0' });
  // CR 500
  await app.fill('#txt-crAmount-0', '500', { insideModal: true });
  await app.assertValue('#txt-crAmount-0', '500');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(1.5);
  // QA_Party_Debtor is a bill-by-bill party: the Bill Adjustment window opens with the amount on an Advance row; Enter accepts it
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
  // Line 2 balances: DR 500.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(.,"500.00")]');
  // Narration
  await app.fill('textarea#remark', 'Test credit note balanced', { optional: true });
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
  // Accounting Trans. > Credit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Credit Note"]');
  // The list opens first
  await app.waitText('Credit Note Voucher List');
  await app.sleep(3);
  // Listed today with amount 500.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]]');
  // Voucher No.
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]])[1]//div[@col-id="voucherNo"]', 'vno');
  await app.screenshot('TC_ACC_028_list');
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
    // Accounting Trans. > Credit Note
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Credit Note"]');
    // The list opens first
    await app.waitText('Credit Note Voucher List');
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
    await app.assertText('QA_Party_Debtor');
    await app.assertText('Additional Charges On Free Items');
    // Delete
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.waitText('Credit Note Voucher List');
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
