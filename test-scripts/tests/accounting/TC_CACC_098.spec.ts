// TC_CACC_098: Receipt list opens with Alt+R and Create starts a new receipt
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, keyboard, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: press Alt+R anywhere in the app
//   - KB: careportal:309517
// Expected:
//   - 'Receipt Voucher List' window opens; Create opens a new receipt
// Destructive: yes
// spec-hash: c0659bb150a82b9f
import { test, expect } from '../../lib/fixtures';

test('Receipt list opens with Alt+R and Create starts a new receipt → in QA GST Billing General → \'Receipt Voucher List\' window opens; Create opens a new receipt', { tag: ['@TC_CACC_098', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_098', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Alt+R
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  await app.screenshot('TC_CACC_098');
  // Create if the list is shown
  await app.click('role=button:Create/F2', { optional: true });
  await app.sleep(3);
  // Receipt Mode takes input
  await app.press('Enter');
  await app.sleep(1.5);
  // New empty receipt ready
  await app.assertVisible('#txt-ledgerLinkID-0');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
