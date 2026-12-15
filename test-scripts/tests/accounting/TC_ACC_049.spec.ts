// TC_ACC_049: Create payment with invalid past entry date - date validation
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md PM-004
//   - Group: accounting / payment (5)
//   - Active: yes
// Destructive: yes
// spec-hash: 41e18d014711c918
import { test, expect } from '../../lib/fixtures';

test('Create payment with invalid past entry date - date validation → in QA GST Billing General → save', { tag: ['@TC_ACC_049', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_049', createsData: true });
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
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(3);
  // Mode: Cash Account (default)
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Additional Charges On Free Items', { insideModal: true });
  await app.sleep(2.5);
  // Ledger Additional Charges On Free Items
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="Additional Charges On Free Items"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-entryDate-0' });
  // Date before the open FY
  await app.fill('#txt-entryDate-0', '01-01-2025', { fixedDate: true });
  await app.press('Enter', { target: '#txt-entryDate-0' });
  await app.sleep(1);
  // Focus leaves the date
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]');
  // Yellow warning toast for the date
  await app.assertVisible('xpath=//*[contains(@class,"notifier__notification--warning")]');
  await app.screenshot('TC_ACC_049');
  // Try to save
  await app.press('End');
  await app.sleep(2);
  // Nothing is saved
  await app.assertNoText('Payment Voucher Saved Successfully');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
