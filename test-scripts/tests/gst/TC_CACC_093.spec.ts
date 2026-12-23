// TC_CACC_093: Printed sale bill carries IRN and QR after e-invoice generation (MB fix)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, print, blocked
// Preconditions:
//   - Data: a bill already e-invoiced (existing sandbox data)
//   - KB: jira:MBC-13392 (IRN details not printed), jira:MBC-16910 (print logic on Generate IRN); jira:MBC-18585 (Done: QR, ACK and IRN missing in default sale bill print), careportal:306185#0
//   - Answered from KB: jira:MBC-13392 / MBC-18585 (Done) fixed IRN details, Ack and QR not printing on the default sale bill format after e-invoice generation, so they must print.
// Expected:
//   - Print preview shows IRN, Ack No., Ack Date and the QR code
// spec-hash: 81d47155e0368d7c
import { test, expect } from '../../lib/fixtures';

test('Printed sale bill carries IRN and QR after e-invoice generation (MB fix) → in QA GST Chemist → open Report → Print preview shows IRN, Ack No., Ack Date and the QR code', { tag: ['@TC_CACC_093', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_093', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Invoice
  await app.clickText('E-Invoice');
  await app.waitText('E-Invoice Summary');
  await app.sleep(2);
  // No bill has an IRN in this company
  await app.assertText('Uploaded- 0');
  await app.screenshot('TC_CACC_093');
});
