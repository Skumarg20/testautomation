// TC_CACC_148: Bank charges journal / payment does not open sale invoice adjustment for the bank ledger
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, banking, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: bank charges ledger under Indirect Expenses
//   - KB: e2e_scripts bank-entry-reconciliation.md BK-11 (Bill Adjustment of sale invoices opened)
// Expected:
//   - No Bill Adjustment window for an expense ledger; voucher saves
// Destructive: yes
// spec-hash: 8091c469fab96076
import { test, expect } from '../../lib/fixtures';

test('Bank charges journal / payment does not open sale invoice adjustment for the ba… → in QA GST Billing General → save → No Bill Adjustment window for an expense ledger; voucher saves', { tag: ['@TC_CACC_148', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_148', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Payment single entry
  await app.press('Control+F2');
  await app.waitText('Payment Voucher');
  await app.sleep(4);
  // Payment Mode Cash
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Exp_BankCharges', { insideModal: true });
  await app.sleep(2.5);
  // QA_Exp_BankCharges
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Exp_BankCharges"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true });
  await app.sleep(2);
  // No Bill Adjustment for the expense ledger
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space()="Bill Adjustment"]');
  // Save
  await app.press('F10');
  await app.waitText('Payment Voucher Saved Successfully');
  await app.screenshot('TC_CACC_148');
});
