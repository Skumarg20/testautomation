// TC_CACC_097: Payment voucher F2 opens create; Space in Payment Mode lists cash and bank ledgers
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, keyboard, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Accounting Transactions > Payment -> F2 -> Space in Payment Mode
//   - KB: careportal:309521
// Expected:
//   - Create opens with F2; Space lists payment modes (Cash Account and bank ledgers); Enter selects one
// Destructive: yes
// spec-hash: 6075cfbfee6cc992
import { test, expect } from '../../lib/fixtures';

test('Payment voucher F2 opens create; Space in Payment Mode lists cash and bank ledg… → in QA GST Billing General → Create opens with F2; Space lists payment modes (Cash Account and ban…', { tag: ['@TC_CACC_097', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_097', createsData: false });
  await app.useCompany('QA GST Billing General');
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
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(3);
  // Payment Mode list
  await app.press('Space');
  await app.sleep(2);
  // Cash Account listed
  await app.waitText('Cash Account');
  // Bank ledger listed
  await app.assertText('QA_Bank_1');
  await app.screenshot('TC_CACC_097_modes');
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="QA_Bank_1"]', { optional: true, insideModal: true });
  // Choose the bank ledger
  await app.press('Enter', { note: 'Choose the bank ledger' });
  await app.sleep(2);
  // Chosen ledger in Payment Mode
  await app.assertText('QA_Bank_1');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
