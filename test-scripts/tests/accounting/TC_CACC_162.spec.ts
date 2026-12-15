// TC_CACC_162: Double click on Save creates only one voucher
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - KB: voucher-flow.md 6.1 step 7 (isSendingRequestToApi lock during save)
// Expected:
//   - One voucher in the list and Day Book
// Destructive: yes
// spec-hash: 2da5ea44671eed76
import { test, expect } from '../../lib/fixtures';

test('Double click on Save creates only one voucher → in QA GST Billing General → pick QA_Exp_BankCharges → save → One voucher in the list and Day Book', { tag: ['@TC_CACC_162', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_162', createsData: true });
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
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Exp_BankCharges', { insideModal: true });
  await app.sleep(2.5);
  // Ledger QA_Exp_BankCharges
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Exp_BankCharges"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '1162');
  await app.assertValue('#txt-drAmount-0', '1162');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Save
  await app.press('F10');
  // Save again at once (double save)
  await app.press('F10');
  await app.waitText('Payment Voucher Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  // Today
  await app.click('xpath=//*[@id="txtToday"]', { optional: true });
  await app.sleep(3);
  // One voucher
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_BankCharges"]][.//div[@col-id="tmp_amount" and contains(.,"1,162.00")]] | //div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_BankCharges"]][.//div[@col-id="tmp_amount" and contains(.,"1162.00")]])[1]');
  // No duplicate voucher
  await app.assertNotVisible('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_BankCharges"]][.//div[@col-id="tmp_amount" and contains(.,"1,162.00")]] | //div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_BankCharges"]][.//div[@col-id="tmp_amount" and contains(.,"1162.00")]])[2]');
  await app.screenshot('TC_CACC_162');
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
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_BankCharges"]][.//div[@col-id="tmp_amount" and contains(.,"162.00")]])[1]//div[@col-id="tmp_ledgername"]');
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
