// TC_ACC_027: Create contra without account name
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md CON-006
//   - Group: accounting / contra (6)
//   - Active: yes
// Destructive: yes
// spec-hash: f312e18972aa03db
import { test, expect } from '../../lib/fixtures';

test('Create contra without account name → in QA Chemist → save', { tag: ['@TC_ACC_027', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_027', createsData: true });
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
  // Close the account list without choosing a ledger
  await app.press('Escape');
  await app.sleep(1.5);
  // Account of line 1 is empty
  await app.assertNotVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)!=""]');
  // Try to save
  await app.press('F10');
  await app.sleep(1);
  // Save refused: yellow warning toast
  await app.assertVisible('xpath=//*[contains(@class,"notifier__notification--warning") or (contains(@class,"notifier__notification") and contains(@class,"warning"))]');
  // No print popup = nothing saved
  await app.assertNoText('Select Format');
  await app.screenshot('TC_ACC_027_warning');
  await app.cleanup(async () => {
    // Close the open window
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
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
