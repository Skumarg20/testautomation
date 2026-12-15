// TC_CACC_101: Receipt from an On Account party saves without the Bill Adjustment window
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, outstanding, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: party ledger Balancing Method = On Account with a debit balance
//   - Manual steps: Receipt -> party -> amount -> Enter -> Save
//   - KB: careportal:309517, careportal:309521 (window does not appear for On Account)
// Expected:
//   - No Bill Adjustment window; voucher saves and the party balance falls by the amount
// Destructive: yes
// spec-hash: 2dcef66145d8aab8
import { test, expect } from '../../lib/fixtures';

test('Receipt from an On Account party saves without the Bill Adjustment window → in QA GST Billing General → save → No Bill Adjustment window; voucher saves and the party balance falls…', { tag: ['@TC_CACC_101', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_101', createsData: true });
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
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_OnAcc', { insideModal: true });
  await app.sleep(2.5);
  // Ledger QA_Party_OnAcc
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Party_OnAcc"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '400');
  await app.assertValue('#txt-drAmount-0', '400');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(2);
  // No Bill Adjustment window
  await app.assertNoText('Bill Adjustment');
  // Save
  await app.press('End');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.screenshot('TC_CACC_101');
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
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Party_OnAcc"]][.//div[@col-id="tmp_amount" and contains(.,"400.00")]])[1]//div[@col-id="tmp_ledgername"]');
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
