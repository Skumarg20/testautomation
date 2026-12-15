// TC_ACC_026: Create contra with mismatched credit and debit amounts
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md CON-005
//   - Group: accounting / contra (6)
//   - Active: yes
// Destructive: yes
// spec-hash: d1b5e99c78314ead
import { test, expect } from '../../lib/fixtures';

test('Create contra with mismatched credit and debit amounts → in QA Chemist → pick QA_Bank_Contra → save', { tag: ['@TC_ACC_026', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_026', createsData: true });
  await app.useCompany('QA Chemist');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Bank ledger for line 2: QA_Bank_Contra, made by tests/accounting/DATA_ACC_contra_ledgers.spec.ts. The ledger this test used to create here was never saved, so the Contra list had no bank ledger (11-Dec-2026, seen live).
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Contra
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]');
  // The list opens first
  await app.waitText('Contra Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Contra Voucher');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Contra: Enter on the date stops on the Cr./Dr. box of line 1 (Cr); one more Enter opens the account list (seen live 11-Dec-2026)
  await app.waitText('Ledger Master', { optional: true, timeoutMs: 5000 });
  await app.press('Enter', { unlessText: 'Ledger Master' });
  // Account list opens for line 1
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash Account', { insideModal: true });
  await app.sleep(2.5);
  // Line 1: Cash Account
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 1 account is Cash Account
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="Cash Account"]');
  // CR amount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-crAmount-0' });
  // CR 500
  await app.fill('#txt-crAmount-0', '500', { insideModal: true });
  await app.assertValue('#txt-crAmount-0', '500');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  // Account list for line 2
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Bank_Contra', { insideModal: true });
  await app.sleep(2.5);
  // Line 2: QA_Bank_Contra
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Bank_Contra"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 2 account is QA_Bank_Contra
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="QA_Bank_Contra"]');
  // DR amount of line 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-1' });
  // DR 300
  await app.fill('#txt-drAmount-1', '300', { insideModal: true });
  await app.assertValue('#txt-drAmount-1', '300');
  await app.press('Enter', { target: '#txt-drAmount-1' });
  await app.sleep(1.5);
  // Bank line: Inst. Type becomes Cheque and Inst. No (6+ characters) is required; steps from TC_ACC_001 (11-Dec-2026, seen live: save waits for it)
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="insno"])[1]', { optional: true });
  await app.fill('#txt-insno-1', '123456');
  await app.press('Enter', { target: '#txt-insno-1' });
  await app.sleep(1.5);
  // Create cheque book? No
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true });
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
  await app.screenshot('TC_ACC_026_warning');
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
