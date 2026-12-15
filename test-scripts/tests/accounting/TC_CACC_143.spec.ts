// TC_CACC_143: Journal with GST Exp ticked records commission expense with input CGST / SGST
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, gst, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ expense ledger 'Commission Paid' (GST applicable), QA_ registered party
//   - Manual steps: Journal -> tick GST Exp -> Dr Commission 10000, Dr SGST Input, Dr CGST Input -> Cr party -> Save
//   - KB: onedrive GST RCM & Self-Invoice xlsx#4 (journal with GST Exp, lines Dr Commission / SGST Input / CGST Input, Cr party, totals equal)
// Expected:
//   - Totals Dr = Cr; input CGST / SGST ledgers increase; ITC appears in GSTR-3B of the month
// Sources: TC_CACC_216 (journal entry), TC_CACC_225 (GST expense popup in payment); onedrive GST RCM & Self-Invoice xlsx#4
// FIXME: No QA expense ledger "Commission Paid" (GST applicable) exists in the QA companies, and the Journal "GST Exp" tick and its tax lines are not recorded in any spec
import { test, expect } from '../../lib/fixtures';

test('Journal with GST Exp → Journal → tick GST Exp → Dr Commission Paid 10,000, Dr SGST Input, Dr CGST Input → Cr registered party → save → totals Dr = Cr, input CGST / SGST increase', { tag: ['@TC_CACC_143', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'No QA expense ledger "Commission Paid" (GST applicable) exists in the QA companies, and the Journal "GST Exp" tick and its tax lines are not recorded in any spec');
  app.meta({ id: 'TC_CACC_143', createsData: true });
  await app.useCompany('QA GST Billing General');
});
