// TC_ACC_044: Create journal with mismatched credit and debit amounts
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md JN-005
//   - Group: accounting / journal (6)
//   - Active: yes
// Destructive: yes
// spec-hash: 6f516ab35c2e711a
import { test, expect } from '../../lib/fixtures';

test('Create journal with mismatched credit and debit amounts → in QA Chemist → save', { tag: ['@TC_ACC_044', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_044', createsData: true });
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
  // Accounting Trans. > Journal
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
  // The list opens first
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Account list opens for line 1
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Additional Charges On Free Items', { insideModal: true });
  await app.sleep(2.5);
  // Line 1: Additional Charges On Free Items
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Additional Charges On Free Items"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 1 account is Additional Charges On Free Items
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="Additional Charges On Free Items"]');
  // DR amount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  // DR 500
  await app.fill('#txt-drAmount-0', '500', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '500');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  // Account list for line 2
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash Account', { insideModal: true });
  await app.sleep(2.5);
  // Line 2: Cash Account
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 2 account is Cash Account
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="Cash Account"]');
  // CR amount of line 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="crAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-crAmount-1' });
  // CR 300
  await app.fill('#txt-crAmount-1', '300', { insideModal: true });
  await app.assertValue('#txt-crAmount-1', '300');
  await app.press('Enter', { target: '#txt-crAmount-1' });
  await app.sleep(1.5);
  // Close a line-3 account list if it opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Try to save (Dr 300 vs Cr 500)
  await app.press('F10');
  await app.sleep(1);
  // Save refused: yellow warning toast
  await app.assertVisible('xpath=//*[contains(@class,"notifier__notification--warning") or (contains(@class,"notifier__notification") and contains(@class,"warning"))]');
  // No print popup = nothing saved
  await app.assertNoText('Select Format');
  await app.screenshot('TC_ACC_044_warning');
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
