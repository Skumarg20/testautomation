// TC_CACC_115: Narration mandatory = Yes blocks saving a voucher with blank narration
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, settings, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Is Narration Mandatory in Accounting Transaction ? = Yes (setting 4504; crawl: Yes on chemist)
//   - Manual steps: Payment -> mode, party, amount, narration only spaces -> Save
//   - Open question: exact warning text
//   - KB: voucher-flow.md 6.1 step 3 (narration trimmed empty -> warning)
// Expected:
//   - A warning is shown and the voucher is not saved
// Destructive: yes
// spec-hash: 4a7d66979eed445d
import { test, expect } from '../../lib/fixtures';

test('Narration mandatory = Yes blocks saving a voucher with blank narration → in QA GST Chemist → set Is Narration Mandatory in Accounting Transac… → save → A warning is shown and the voucher is not saved', { tag: ['@TC_CACC_115', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_115', createsData: true });
  await app.useCompany('QA GST Chemist', { preconds: ['Is Narration Mandatory in Accounting Transaction ? = Yes'] });
  // Precondition: Is Narration Mandatory in Accounting Transaction ? = Yes
  await app.ensureSetting('Is Narration Mandatory in Accounting Transaction ? = Yes', { optionalEnv: true });
  await app.setSetting('Is Narration Mandatory in Accounting Transaction ? = Yes');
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
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // Ledger QA_Supplier_Reg
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '10');
  await app.assertValue('#txt-drAmount-0', '10');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Narration only spaces
  await app.fill('xpath=(//textarea)[1]', '   ');
  // Save
  await app.press('End');
  // Narration warning
  await app.assertVisible('xpath=//*[contains(@class,"notifier__notification--warning")]');
  await app.assertNoText('Payment Voucher Saved Successfully');
  await app.fill('xpath=(//textarea)[1]', 'QA narration 115');
  // Save again
  await app.press('End');
  await app.waitText('Payment Voucher Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.screenshot('TC_CACC_115');
  await app.cleanup(async () => {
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
    // This Week
    await app.click('xpath=//*[@id="txtthisweek"]', { optional: true });
    await app.sleep(3);
    // Focus the test voucher
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier_Reg"]][.//div[@col-id="tmp_amount" and contains(.,"10.00")]])[1]//div[@col-id="tmp_ledgername"]');
    await app.sleep(1);
    // Open the voucher
    await app.press('Enter');
    await app.sleep(4);
    // Delete
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
