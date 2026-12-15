// TC_ACC_043: Create journal without debit account
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md JN-004
//   - Group: accounting / journal (6)
//   - Active: yes
// Destructive: yes
// spec-hash: 11f1bc4a1860bb9b
import { test, expect } from '../../lib/fixtures';

test('Create journal without debit account → in QA GST Billing General → save', { tag: ['@TC_ACC_043', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_043', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(3);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash Account', { insideModal: true });
  await app.sleep(2.5);
  // Ledger Cash Account
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Cr./Dr. of row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="creditOrDebit"])[1]');
  // Set row 1 to Cr
  await app.press('C');
  await app.press('Enter');
  await app.sleep(1);
  // Credit amount of row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '100');
  await app.assertValue('#txt-crAmount-0', '100');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(2);
  // Close the row-2 ledger list, leave row 2 empty
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Save with only one side
  await app.press('End');
  // Yellow warning toast: no debit account
  await app.assertVisible('xpath=//*[contains(@class,"notifier__notification--warning")]');
  await app.screenshot('TC_ACC_043');
  await app.assertNoText('Journal Voucher Saved Successfully');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
