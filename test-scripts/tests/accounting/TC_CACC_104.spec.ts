// TC_CACC_104: Saving the adjustment with an unadjusted remainder asks to transfer it into Advance
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, outstanding, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: party with one pending bill of 500
//   - Manual steps: Receipt 800 -> select the bill (500 adjusted) -> F10
//   - KB: bill.adjustment.new.component.ts:1687 (via e2e_scripts outstanding-advance.md)
// Expected:
//   - Prompt '300 Amount will be transfered into Advance. Want to proceed ?'; Yes saves 500 against the bill and 300 as advance
// Destructive: yes
// spec-hash: 78d9839d8dea08b0
import { test, expect } from '../../lib/fixtures';

test('Saving the adjustment with an unadjusted remainder asks to transfer it into Adv… → in QA GST Billing General → save → Prompt \'300 Amount will be transfered into Advance. Want to proceed ?…', { tag: ['@TC_CACC_104', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_104', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Mode: Cash Account (default)
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Ledger QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '800');
  await app.assertValue('#txt-drAmount-0', '800');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Adjust the 500 bill
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][contains(.,"500.00")]//span[contains(@class,"checkbox")])[1]', { insideModal: true });
  await app.sleep(1);
  // Save the adjustment
  await app.press('F10');
  await app.waitText('300 Amount will be transfered into Advance');
  await app.screenshot('TC_CACC_104_prompt');
  // Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes" or normalize-space()="Proceed"]', { insideModal: true });
  await app.sleep(3);
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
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
    // Accounting Trans. > Receipt
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Receipt"]');
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    // This Week
    await app.click('xpath=//*[@id="txtthisweek"]', { optional: true });
    await app.sleep(3);
    // Focus the test voucher
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Party_Debtor"]][.//div[@col-id="tmp_amount" and contains(.,"800.00")]])[1]//div[@col-id="tmp_ledgername"]');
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
