// TC_CACC_211: Payment opens in single entry with Payment Mode; the radio switches to double entry with Voucher No.
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Is double entry required = Yes
//   - Manual steps: Accounting Transactions > Payment -> Create -> switch the Single / Double radio
//   - KB: menu-master/voucher-entry-modes.md (51/53 single, 52/54 double; viewMode radio), voucher-flow.md 4.1
// Expected:
//   - Single entry shows 'Payment Mode' and a line date column; double entry shows Date and 'Voucher No.' in the header and a Cr/Dr column
// Destructive: yes
// spec-hash: 30dae9abf5b23c28
import { test, expect } from '../../lib/fixtures';

test('Payment opens in single entry with Payment Mode; the radio switches to double e… → in QA Billing General → Single entry shows \'Payment Mode\' and a line date column; double entr…', { tag: ['@TC_CACC_211', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_211', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Is double entry required = Yes'] });
  // Precondition: Is double entry required = Yes
  await app.ensureSetting('Is double entry required = Yes', { optionalEnv: true });
  // Shows the Single / Double radio
  await app.setSetting('Is double entry required = Yes');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Mouse over the side menu (it expands)
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Side menu Accounting Trans.
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]');
  await app.sleep(1);
  // Accounting Trans. > Payment
  await app.click('xpath=//a[@title="Payment"]', { optional: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown', { optional: true });
  // Group was closed: click it again
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]', { optional: true });
  await app.sleep(1);
  // Link (if not opened yet)
  await app.click('xpath=//a[@title="Payment"]', { optional: true });
  await app.waitText('Payment Voucher List');
  await app.sleep(2);
  // Create/F2: new Payment
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  // Single entry header
  await app.assertText('Payment Mode');
  // No Voucher No. in single entry
  await app.assertNotVisible('[formcontrolname="voucherNo"]');
  // Radio: Double
  await app.clickText('Double Entry');
  await app.sleep(2);
  // Voucher No. shown
  await app.assertVisible('[formcontrolname="voucherNo"]');
  // Date shown
  await app.assertVisible('[formcontrolname="entryDate"]');
  // Cr/Dr column
  await app.assertVisible('xpath=//div[@col-id="creditOrDebit"]');
  // Back to single
  await app.clickText('Single Entry');
  await app.sleep(2);
  await app.assertText('Payment Mode');
  await app.screenshot('TC_CACC_211');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
