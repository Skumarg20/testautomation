// TC_ACC_032: Create credit note with mismatched credit and debit amounts
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md CN-005
//   - Group: accounting / credit-note (6)
//   - Active: yes
// Destructive: yes
// spec-hash: 947f62a3d2083db6
// Corrected 11-Dec-2026 (QA review remark in 'accounting test cases11_12.xlsx'): a credit note is made on a party ledger, so line 1 uses QA_Party_Debtor instead of Cash Account.
import { test, expect } from '../../lib/fixtures';

test('Create credit note with mismatched credit and debit amounts → in QA Chemist → pick party QA_Party_Debtor → save', { tag: ['@TC_ACC_032', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_032', createsData: true });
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
  // DR amount of line 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-1' });
  // DR 300
  await app.fill('#txt-drAmount-1', '300', { insideModal: true });
  await app.assertValue('#txt-drAmount-1', '300');
  await app.press('Enter', { target: '#txt-drAmount-1' });
  await app.sleep(1.5);
  // The app adds the next line itself (for Dr<>Cr with the remaining amount) and may open its account list: close the list if open, then F10 (11-Dec-2026, seen live)
  await app.waitText('Ledger Master', { optional: true, timeoutMs: 5000 });
  await app.press('Escape', { ifText: 'Ledger Master' });
  await app.sleep(1);
  // Try to save (Dr 300 vs Cr 500)
  await app.press('F10');
  await app.sleep(1.5);
  // Save refused: yellow warning toast
  await app.assertVisible('xpath=//*[contains(@class,"notifier__notification--warning") or (contains(@class,"notifier__notification") and contains(@class,"warning"))]');
  // No print popup = nothing saved
  await app.assertNoText('Select Format');
  await app.screenshot('TC_ACC_032_warning');
  await app.cleanup(async () => {
    // Close the account list if it is open (Escape on the grid itself would open it again, 11-Dec-2026, seen live)
    await app.press('Escape', { ifText: 'Ledger Master' });
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { ifText: 'Ledger Master' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
