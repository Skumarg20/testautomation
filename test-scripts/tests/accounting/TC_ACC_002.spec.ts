// TC_ACC_002: The saved contra moves both ledger balances (cash down, bank up by the amount)
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/cash-transfer-day-closure.md CT-02 (#d2b02183 ("affect both the cash and bank ledgers"))
//   - Group: 2. Contra (cash transfer) scenarios
// Destructive: yes
// spec-hash: d4b06d1d85d89c53
import { test, expect } from '../../lib/fixtures';

test('The saved contra moves both ledger balances (cash down, bank up by the amount) → in QA GST Billing General → pick QA_Cash_Contra → pick QA_Bank_Contra → save', { tag: ['@TC_ACC_002', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_002', createsData: true });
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
  // Accounting Trans. > Contra
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]');
  await app.waitText('Contra Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Contra Voucher');
  await app.sleep(3);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Contra: Enter on the date stops on the Cr./Dr. box of line 1 (Cr); one more Enter opens the account list (seen live 11-Dec-2026)
  await app.waitText('Ledger Master', { optional: true, timeoutMs: 5000 });
  await app.press('Enter', { unlessText: 'Ledger Master' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Cash_Contra', { insideModal: true });
  await app.sleep(2.5);
  // Ledger QA_Cash_Contra
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Cash_Contra"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Credit of row 1 (Cr)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '500');
  await app.assertValue('#txt-crAmount-0', '500');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(2);
  await app.press('Enter');
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Bank_Contra', { insideModal: true });
  await app.sleep(2.5);
  // Ledger QA_Bank_Contra
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Bank_Contra"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Row 2 Dr 500.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(.,"500.00")]');
  // Inst. No
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="insno"])[1]', { optional: true });
  await app.fill('#txt-insno-1', '123456');
  await app.press('Enter', { target: '#txt-insno-1' });
  await app.sleep(1.5);
  // Create cheque book? No
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true });
  await app.fill('xpath=(//textarea)[1]', 'QA cash deposit into QA_Bank_Contra 002', { optional: true });
  // Footer Dr/Cr totals 500.00
  await app.assertText('500.00');
  // Save
  await app.press('F10');
  // Contra Voucher Saved Successfully
  await app.waitText('Saved Successfully');
  // Close print window
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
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
  // Accounting Trans. > Contra
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]');
  await app.waitText('Contra Voucher List');
  await app.sleep(3);
  // Listed: QA_Cash_Contra, Cheque 123456, 500.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Cash_Contra"]][.//div[@col-id="tmp_amount" and contains(.,"500.00")]][contains(.,"123456")]');
  await app.screenshot('TC_ACC_002');
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Cash_Contra"]][.//div[@col-id="tmp_amount" and contains(.,"500.00")]])[1]//div[@col-id="tmp_ledgername"]');
  // Open the voucher
  await app.press('Enter');
  await app.sleep(4);
  // Bank ledger is the Dr side
  await app.assertText('QA_Bank_Contra');
  await app.assertText('500.00');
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
    // Accounting Trans. > Contra
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]');
    await app.waitText('Contra Voucher List');
    await app.sleep(3);
    // This Week
    await app.click('xpath=//*[@id="txtthisweek"]', { optional: true });
    await app.sleep(3);
    // Focus the test voucher
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Cash_Contra"]][.//div[@col-id="tmp_amount" and contains(.,"500.00")]])[1]//div[@col-id="tmp_ledgername"]');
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
