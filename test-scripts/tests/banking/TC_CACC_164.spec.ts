// TC_CACC_164: Cheque number picker in payment lists only Available cheques of the selected bank's book
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: banking   Priority: p1   Category: CORE
// Tags: trade:all, banking, settings, hand-written, not-run-yet
// Preconditions:
//   - Settings: Cheque book management = Yes
//   - Data: QA_ cheque book 000001-000010 for bank A; cheque 000001 already used
//   - KB: shared-module components-b EditInstNoSelection (cheque picker filters Available leaves), pdc-transaction-analysis.md 5.1
// Expected:
//   - Picker shows 000002..000010 for bank A only; 000001 is not offered
// Sources: backend/knowledge/accounts.yaml (Cheque Book); control_room.yaml (Cheque book management qa all Yes)
// FIXME: Needs a bank ledger with a cheque book; no QA bank / cheque book exists and the cheque book master and picker are not recorded (a real bank must not be used)
import { test, expect } from '../../lib/fixtures';

test('Cheque picker → Cheque book management = Yes → cheque book 000001-000010 for bank A with 000001 used → payment from bank A → picker offers 000002..000010 only', { tag: ['@TC_CACC_164', '@p1', '@banking'] }, async ({ app }) => {
  test.fixme(true, 'Needs a bank ledger with a cheque book; no QA bank / cheque book exists and the cheque book master and picker are not recorded (a real bank must not be used)');
  app.meta({ id: 'TC_CACC_164', createsData: true });
  await app.useCompany('QA GST Billing General');
});
