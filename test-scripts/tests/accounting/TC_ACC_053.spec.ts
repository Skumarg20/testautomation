// TC_ACC_053: Create receipt without account name - missing account validation
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md RC-003
//   - Group: accounting / receipt (5)
//   - Active: yes
// Destructive: yes
// spec-hash: 457275a6d162e1a8
import { test, expect } from '../../lib/fixtures';

test('Create receipt without account name - missing account validation → in QA GST Billing General → save', { tag: ['@TC_ACC_053', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_053', createsData: true });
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
  // Accounting Trans. > Receipt
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Receipt"]');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Receipt Voucher');
  await app.sleep(3);
  // Mode: Cash Account (default)
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  // Close the picker without choosing
  await app.press('Escape');
  await app.sleep(1);
  // Save with no account
  await app.press('End');
  // Yellow warning toast: account missing
  await app.assertVisible('xpath=//*[contains(@class,"notifier__notification--warning")]');
  await app.screenshot('TC_ACC_053');
  await app.assertNoText('Receipt Voucher Saved Successfully');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
