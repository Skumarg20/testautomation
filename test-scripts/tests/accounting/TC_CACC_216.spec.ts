// TC_CACC_216: Voucher number blank is saved as blank in double entry (no auto mint)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, numbering, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Open question: re-checked KB - only a support complaint that voucher numbers were not generated; is a blank voucher number acceptable to the business?
//   - KB: business-rules.md 2 (a voucher number is minted only when it collides, never when blank), voucher-flow.md 8 findings (client sent voucherNo empty); support:cluster:accounts:voucher:5 (voucher number not generated automatically) (re-checked)
// Expected:
//   - Document actual behaviour: blank stays blank or gets a number; list and Day Book show it consistently
// Destructive: yes
// spec-hash: c165b5556ea0ae5b
import { test, expect } from '../../lib/fixtures';

test('Voucher number blank is saved as blank in double entry (no auto mint) → in QA GST Billing General → save → Document actual behaviour: blank stays blank or gets a number; list a…', { tag: ['@TC_CACC_216', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_216', createsData: true });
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
  // Voucher No.
  await app.click('[formcontrolname="voucherNo"]');
  await app.press('Control+A', { target: '[formcontrolname="voucherNo"]' });
  await app.press('Backspace', { target: '[formcontrolname="voucherNo"]' });
  // Dismiss a number prompt
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Voucher No. blank
  await app.assertValue('[formcontrolname="voucherNo"]', '');
  await app.click('input[id^="txtEntryDate"]');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Exp_BankCharges', { insideModal: true });
  await app.sleep(2.5);
  // Ledger QA_Exp_BankCharges
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Exp_BankCharges"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '150');
  await app.assertValue('#txt-drAmount-0', '150');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter');
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Ledger Cash
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="Cash"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Cr Cash 150.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"150.00")]');
  // Save
  await app.press('F10');
  // Saved - print popup (save does not fail)
  await app.waitText('Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.click('role=button:Close', { optional: true });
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
  // Accounting Trans. > Journal
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Journal listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_BankCharges"]][.//div[@col-id="tmp_amount" and contains(.,"150.00")]]');
  // Stored voucher no. (blank or minted)
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_BankCharges"]][.//div[@col-id="tmp_amount" and contains(.,"150.00")]])[1]//div[@col-id="voucherNo"]', 'jv');
  await app.screenshot('TC_CACC_216');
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
    // Accounting Trans. > Journal
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    // This Week
    await app.click('xpath=//*[@id="txtthisweek"]', { optional: true });
    await app.sleep(3);
    // Focus the test voucher
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_BankCharges"]][.//div[@col-id="tmp_amount" and contains(.,"150.00")]])[1]//div[@col-id="tmp_ledgername"]');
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
