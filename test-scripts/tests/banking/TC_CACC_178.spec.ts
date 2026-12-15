// TC_CACC_178: Deposited PDC posts a receipt into the bank and reduces the party outstanding
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: banking   Priority: p1   Category: CORE
// Tags: trade:all, banking, outstanding, unverified, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ PDC receipt 1000 adjusted against a bill
//   - Open question: re-checked KB - careportal:296800/296797 show the PDC entry is adjusted against a bill at entry; when outstanding changes (entry or deposit) is not stated explicitly.
//   - KB: careportal:296800, pdc-transaction-analysis.md 2 (PDC Receipt is recorded against the party with no bank ledger; money moves to the bank only when the pay-in slip with slip no., bank, deposit date is posted); careportal:296797#0 (re-checked)
// Expected:
//   - Before the pay-in slip the bank ledger is unchanged; after posting the slip the bank is debited 1000
//   - Outstanding of the bill becomes 0 (at entry or at deposit, per the answer to the open question)
// Sources: careportal:296800, pdc-transaction-analysis.md 2
// FIXME: Needs a QA bank ledger and the PDC / pay-in slip screens (not recorded); when the outstanding changes is an open question in the case
import { test, expect } from '../../lib/fixtures';

test('Deposited PDC → PDC receipt 1,000 against a bill → pay-in slip posted → bank debited 1,000; bill outstanding 0', { tag: ['@TC_CACC_178', '@p1', '@banking'] }, async ({ app }) => {
  test.fixme(true, 'Needs a QA bank ledger and the PDC / pay-in slip screens (not recorded); when the outstanding changes is an open question in the case');
  app.meta({ id: 'TC_CACC_178', createsData: true });
  await app.useCompany('QA GST Billing General');
});
