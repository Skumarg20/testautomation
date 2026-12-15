// TC_CACC_137: Voucher date outside the current financial year is refused
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, date, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Journal -> date 31-03 of the previous FY (company has only current FY open) -> Save
//   - KB: voucher-flow.md / open-questions Q9 (financial-year bound checked in the browser)
// Expected:
//   - Save is refused; no voucher is created
// Destructive: yes
// spec-hash: a25be340a155df0e
import { test, expect } from '../../lib/fixtures';

test('Voucher date outside the current financial year is refused → in QA GST Billing General → open Journal → pick QA_Party_Debtor → save → Save is refused; no voucher is created', { tag: ['@TC_CACC_137', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_137', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.openScreen('journal');
  await app.sleep(3);
  // Create/F2 on the voucher list (skipped if the new form is already open)
  await app.click('xpath=//button[contains(normalize-space(),"Create")]', { optional: true });
  await app.waitText('Journal Voucher');
  await app.sleep(3);
  await app.readValue('[id^="txtEntryDate"]', 'today');
  await app.click('[id^="txtEntryDate"]');
  await app.press('Control+A', { target: '[id^="txtEntryDate"]' });
  // 31-03 of the previous FY (current FY 2026-27)
  await app.fill('[id^="txtEntryDate"]', '31-03-2026', { fixedDate: true });
  await app.press('Enter', { target: '[id^="txtEntryDate"]' });
  await app.sleep(2);
  // Row 1 Cr./Dr. = Dr
  await app.select('#drp-creditOrDebit-0', 'Dr');
  await app.sleep(1);
  // Open ledger list (row 0)
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open ledger list (row 0)' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 10
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Row 2 Cr./Dr. = Cr
  await app.select('#drp-creditOrDebit-1', 'Cr');
  await app.sleep(1);
  // Open ledger list (row 1)
  await app.press('Space', { target: '#txt-ledgerLinkID-1', note: 'Open ledger list (row 1)' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash Account', { insideModal: true });
  await app.sleep(2.5);
  // Cash Account
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // F10 / End: save
  await app.press('F10');
  await app.sleep(2.5);
  await app.screenshot('TC_CACC_137_msg');
  // Journal not saved
  await app.assertNoText('Saved Successfully');
  // Form still open (not saved)
  await app.assertVisible('#txt-ledgerLinkID-0');
  await app.screenshot('TC_CACC_137');
  // Close without saving
  await app.press('Escape');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
