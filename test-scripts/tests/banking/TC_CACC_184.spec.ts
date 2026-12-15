// TC_CACC_184: Online Reconciliation Excel Mode maps statement columns and imports rows
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: banking   Priority: p1   Category: SUPPORTING
// Tags: trade:all, banking, import, hand-written, not-run-yet
// Preconditions:
//   - Data: own Excel statement with Date, Cheque no., Deposit, Withdrawal, Balance, Remarks columns
//   - Manual steps: Banking > Online Reconciliation -> Bank -> Excel Mode -> choose file -> map columns (Reference column, Additional column optional) -> Import
//   - KB: system-kb banking.md bankstatment (BankStatementAutoComponent: Excel Mode / API Mode, Reference column, Additional column, grid Sr No., Date, CHQ./DD No., Deposit, Withdrawls, Clearing Date, Remarks / Transaction ID, Balance, Status)
// Expected:
//   - 'Statement as per Bank' grid shows the imported rows with Status; 'Ledger in Margbooks' shows the book side
// Sources: system-kb banking.md bankstatment
// FIXME: Needs a QA bank ledger and a statement Excel file; file upload is not ported to the Playwright library (PORT_NOTES: upload not ported)
import { test, expect } from '../../lib/fixtures';

test('Online Reconciliation Excel Mode → Banking > Online Reconciliation → bank → Excel Mode → choose a statement file → map columns → Import → rows shown with Status', { tag: ['@TC_CACC_184', '@p1', '@banking'] }, async ({ app }) => {
  test.fixme(true, 'Needs a QA bank ledger and a statement Excel file; file upload is not ported to the Playwright library (PORT_NOTES: upload not ported)');
  app.meta({ id: 'TC_CACC_184', createsData: true });
  await app.useCompany('QA GST Billing General');
});
