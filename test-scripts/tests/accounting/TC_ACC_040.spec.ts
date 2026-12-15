// TC_ACC_040: Create journal with balanced Cr and Dr entries
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md JN-001
//   - Group: accounting / journal (6)
//   - Active: yes
// Destructive: yes
// spec-hash: c982304218a826ad
import { test, expect } from '../../lib/fixtures';

test('Create journal with balanced Cr and Dr entries → in QA Chemist → save', { tag: ['@TC_ACC_040', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_040', createsData: true });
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
  // Line 2 balances: CR 500.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"500.00")]');
  // Narration
  await app.fill('textarea#remark', 'Test journal balanced', { optional: true });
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
  // Accounting Trans. > Journal
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
  // The list opens first
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Listed today with amount 500.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]]');
  // Voucher No.
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][.//div[@col-id="entryDate" and normalize-space(.)="{today}"]])[1]//div[@col-id="voucherNo"]', 'vno');
  await app.screenshot('TC_ACC_040_list');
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
    // Accounting Trans. > Journal
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
    // The list opens first
    await app.waitText('Journal Voucher List');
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
    await app.assertText('Additional Charges On Free Items');
    await app.assertText('Cash Account');
    // Delete
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.waitText('Journal Voucher List');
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
