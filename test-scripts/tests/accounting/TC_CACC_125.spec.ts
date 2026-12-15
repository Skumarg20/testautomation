// TC_CACC_125: Receipt voucher 'Voucher No. Required ?' = Yes shows the voucher number column
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Receipt -> Create -> Settings icon -> Voucher No. Required ? = Yes -> Esc; then No
//   - KB: careportal:296678
// Expected:
//   - With Yes a Voucher No. column is enabled in the receipt; with No it is hidden
// Destructive: yes
// spec-hash: 94cbe2859044195b
import { test, expect } from '../../lib/fixtures';

test('Receipt voucher \'Voucher No. Required ?\' = Yes shows the voucher number column → in QA Billing General → With Yes a Voucher No. column is enabled in the receipt; with No it i…', { tag: ['@TC_CACC_125', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_125', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(3);
  // Settings gear of the voucher
  await app.click('#aControlRoomSetting');
  await app.waitText('Voucher No. Required');
  await app.sleep(1);
  await app.select('xpath=//*[contains(normalize-space(text()),"Voucher No. Required")]/following::select[1]', 'Yes');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(3);
  // Voucher No. column shown
  await app.assertVisible('xpath=//div[@role="columnheader"][contains(normalize-space(),"Voucher No")]');
  await app.screenshot('TC_CACC_125_yes');
  await app.cleanup(async () => {
    await app.click('#aControlRoomSetting');
    await app.waitText('Voucher No. Required');
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.select('xpath=//*[contains(normalize-space(text()),"Voucher No. Required")]/following::select[1]', 'No');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(3);
  // Voucher No. column hidden
  await app.assertNotVisible('xpath=//div[@role="columnheader"][contains(normalize-space(),"Voucher No")]');
  await app.screenshot('TC_CACC_125_no');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
