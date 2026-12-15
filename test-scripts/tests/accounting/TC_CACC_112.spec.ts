// TC_CACC_112: Short amount above the configured short limit is refused
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, negative, settings, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Short Amount Limit Required = Yes with a limit (crawl: Yes)
//   - Open question: re-checked KB (docs) - nothing on where the short limit is set or its message.
// Expected:
//   - Short amount above the limit is not accepted; at the limit it is accepted
// Destructive: yes
// spec-hash: 54dbac3738c2371f
import { test, expect } from '../../lib/fixtures';

test('Short amount above the configured short limit is refused → in QA GST Billing General → pick QA_Party_Debtor → Short amount above the limit is not accepted; at the limit it is acce…', { tag: ['@TC_CACC_112', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_112', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Short Amount Limit Required = Yes with a limit'] });
  // Precondition: Short Amount Limit Required = Yes with a limit
  await app.ensureSetting('Short Amount Limit Required = Yes with a limit', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertSetting('Short Amount Required = Yes');
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Receipt Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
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
  await app.press('9', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('9', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 990
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-crAmount-0' });
  await app.press('1', { target: '#txt-crAmount-0' });
  await app.press('1', { target: '#txt-crAmount-0' });
  // Short 11 (above limit 10)
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(2);
  await app.screenshot('TC_CACC_112_short11');
  // close a warning / adjustment if open
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // 11 not accepted
  await app.assertNotVisible('xpath=//input[@id="txt-crAmount-0" and (@value="11" or @value="11.00")]');
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]', { optional: true });
  await app.press('Control+A', { target: '#txt-crAmount-0' });
  await app.press('1', { target: '#txt-crAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-crAmount-0' });
  await app.sleep(0.3);
  // Short 10 (at the limit)
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(2);
  // close Bill Adjustment
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Short 10 accepted
  await app.assertText('10.00');
  await app.screenshot('TC_CACC_112');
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
