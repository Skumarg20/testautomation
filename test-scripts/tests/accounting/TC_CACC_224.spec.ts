// TC_CACC_224: Current Balance line shows the selected ledger's closing balance
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Payment -> select a party with a known balance
//   - KB: template-analysis-transaction.md 7.1 ('Current Balance' heading with closingBalance), reviewer-notes part 6
// Expected:
//   - 'Current Balance' shows the same balance as the ledger report
// Destructive: yes
// spec-hash: 9569e30d906e815d
import { test, expect } from '../../lib/fixtures';

test('Current Balance line shows the selected ledger\'s closing balance → in QA Billing General → pick QA_Supplier_Reg → \'Current Balance\' shows the same balance as the ledger report', { tag: ['@TC_CACC_224', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_224', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Payment single entry
  await app.press('Control+F2');
  await app.waitText('Payment Voucher');
  await app.sleep(4);
  // Payment Mode Cash
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // Balance shown in the ledger list
  await app.readValue('xpath=//ngb-modal-window//div[contains(@class,"ag-row")][.//div[@col-id][normalize-space()="QA_Supplier_Reg"]]//div[@col-id="0"]', 'bal1', { note: 'Balance shown in the ledger list' });
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Current Balance');
  // Current Balance = ledger closing balance
  await app.assertText('{ctx.bal1}', { note: 'Current Balance = ledger closing balance' });
  await app.screenshot('TC_CACC_224');
  await app.press('Escape');
  await app.sleep(1.5);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
