// TC_CACC_186: Reconcile auto-matches statement rows to book entries by reference and amount
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: banking   Priority: p1   Category: CORE
// Tags: trade:all, banking, reconcile, unverified, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ receipt by cheque 123456 for 5000 and an imported statement row with 123456 / 5000
//   - Open question: re-checked KB - design doc Bank_Reconcilation_v1.0#2 has an 'Automatic Reconciliation Logic' section, but the rule text was cut; match rule still to be confirmed.
//   - KB: API BankReconciliation/BankReconciliationAutoMap (dbo.bankRecoAuto); onedrive Bank_Reconcilation_v1.0.docx#2 (Automatic Reconciliation Logic section)
// Expected:
//   - After Reconcile both rows show matched / cleared with the statement date as clearing date
// Sources: API BankReconciliation/BankReconciliationAutoMap; Bank_Reconcilation_v1.0#2
// FIXME: Depends on TC_CACC_184 (statement import, not possible without upload) and a QA bank; the match rule is an open question in the case
import { test, expect } from '../../lib/fixtures';

test('Reconcile auto-match → receipt by cheque 123456 for 5,000 + imported statement row 123456 / 5,000 → Reconcile → both matched with the statement date', { tag: ['@TC_CACC_186', '@p1', '@banking'] }, async ({ app }) => {
  test.fixme(true, 'Depends on TC_CACC_184 (statement import, not possible without upload) and a QA bank; the match rule is an open question in the case');
  app.meta({ id: 'TC_CACC_186', createsData: true });
  await app.useCompany('QA GST Billing General');
});
