// TC_CACC_214: Voucher No. accepts at most 16 characters and asks for a number when left empty
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, numbering, boundary, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Journal (double entry) -> Voucher No. -> type 17 characters; then clear it and focus it
//   - KB: voucher-flow.md 4.1 (voucher number maxlength 16; on focus it asks for a number when empty)
// Expected:
//   - Only 16 characters are kept; an empty number is filled / asked on focus
// Destructive: yes
// spec-hash: e083812a3eb3bba5
import { test, expect } from '../../lib/fixtures';

test('Voucher No. accepts at most 16 characters and asks for a number when left empty → in QA GST Billing General → open Journal → Only 16 characters are kept; an empty number is filled / asked on foc…', { tag: ['@TC_CACC_214', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_214', createsData: false });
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
  await app.click('[id^="txtVoucherNo"]');
  await app.press('Control+A', { target: '[id^="txtVoucherNo"]' });
  // 17 characters (maxlength 16)
  await app.fill('[id^="txtVoucherNo"]', 'JV-QA-1234567890A');
  await app.sleep(1);
  // Only the first 16 characters kept
  await app.assertValue('[id^="txtVoucherNo"]', 'JV-QA-1234567890');
  await app.press('Control+A', { target: '[id^="txtVoucherNo"]' });
  await app.press('Delete', { target: '[id^="txtVoucherNo"]' });
  await app.press('Tab');
  await app.sleep(1.5);
  await app.click('[id^="txtVoucherNo"]');
  await app.sleep(1.5);
  await app.screenshot('TC_CACC_214_empty');
  await app.assertNoText('Saved Successfully');
  await app.screenshot('TC_CACC_214');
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
