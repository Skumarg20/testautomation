// TC_ACC_052: Create receipt with short amount - store for reuse
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md RC-002
//   - Group: accounting / receipt (5)
//   - Active: yes
// Destructive: yes
// spec-hash: f306af3372f35e21
import { test, expect } from '../../lib/fixtures';

test('Create receipt with short amount - store for reuse → in QA GST Billing General → save', { tag: ['@TC_ACC_052', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_052', createsData: true });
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
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Additional Charges On Free Items', { insideModal: true });
  await app.sleep(2.5);
  // Ledger Additional Charges On Free Items
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="Additional Charges On Free Items"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '10000');
  await app.assertValue('#txt-drAmount-0', '10000');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '500');
  await app.assertValue('#txt-crAmount-0', '500');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(2);
  // Close a ledger/adjustment window if it opens
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Narration
  await app.fill('xpath=(//textarea)[1]', 'Receipt with short amount');
  // Save
  await app.press('End');
  // Save window if shown
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]', { optional: true, insideModal: true });
  await app.waitText('Receipt Voucher Saved Successfully');
  // Close print window
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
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
  // This Week
  await app.click('xpath=//*[@id="txtthisweek"]');
  await app.sleep(3);
  // Voucher kept and listed under This Week
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"10,000.00") or contains(.,"10000.00") or contains(.,"10,500.00") or contains(.,"10500.00")]');
  await app.screenshot('TC_ACC_052');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
