// TC_ACC_022: Create contra with balanced Cr and Dr entries
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md CON-001
//   - Group: accounting / contra (6)
//   - Active: yes
// Destructive: yes
// spec-hash: 4c2f735ed04dea1d
import { test, expect } from '../../lib/fixtures';

test('Create contra with balanced Cr and Dr entries → in QA Chemist → pick QA_Bank_Contra → save', { tag: ['@TC_ACC_022', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_022', createsData: true });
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
  // Line 2 balances: DR 500.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(.,"500.00")]');
  // Bank line: Inst. Type becomes Cheque and Inst. No (6+ characters) is required; steps from TC_ACC_001 (11-Dec-2026, seen live: save waits for it)
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="insno"])[1]', { optional: true });
  await app.fill('#txt-insno-1', '123456');
  await app.press('Enter', { target: '#txt-insno-1' });
  await app.sleep(1.5);
  // Create cheque book? No
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true });
  // Narration
  await app.fill('textarea#remark', 'Test contra balanced', { optional: true });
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
  // Accounting Trans. > Contra
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]');
  // The list opens first
  await app.waitText('Contra Voucher List');
  await app.sleep(3);
  // Listed today with amount 500.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]]');
  // Voucher No.
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]])[1]//div[@col-id="voucherNo"]', 'vno');
  await app.screenshot('TC_ACC_022_list');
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
    // Accounting Trans. > Contra
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]');
    // The list opens first
    await app.waitText('Contra Voucher List');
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
    await app.assertText('Cash Account');
    await app.assertText('QA_Bank_Contra');
    // Delete
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.waitText('Contra Voucher List');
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
