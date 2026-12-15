// TC_CACC_191: Denomination count total equals sum of note count times note value at Stop Billing
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: SUPPORTING
// Tags: trade:all, accounting, calculation, hand-written, not-run-yet
// Preconditions:
//   - Settings: Daily Cashbook = Yes
//   - Manual steps: Stop Billing -> enter 2 x 500, 3 x 100, 4 x 10
//   - KB: careportal:308994 (Cash Transfer amount auto picks the denomination value), system-kb cashbook.md (Stop Billing steps)
// Expected:
//   - Stop Billing shows four steps: review of cash sales and expenses, cash denominations, count stock items, final submit
//   - Total shows 1340; with Cash Transfer ticked the transfer amount pre-fills 1340 and can be edited
// Sources: backend/knowledge/extra/accounts_more.yaml (stop billing); careportal:308994
// FIXME: The Stop Billing screen (steps, denomination grid, Cash Transfer) is not recorded in any spec; selectors exist only as a code summary (backend/knowledge/extra/accounts_more.yaml stop billing)
import { test, expect } from '../../lib/fixtures';

test('Denomination count at Stop Billing → Daily Cashbook = Yes → Stop Billing → 2 x 500, 3 x 100, 4 x 10 → total 1,340 (1,000 + 300 + 40) → Cash Transfer pre-fills 1,340', { tag: ['@TC_CACC_191', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'The Stop Billing screen (steps, denomination grid, Cash Transfer) is not recorded in any spec; selectors exist only as a code summary (backend/knowledge/extra/accounts_more.yaml stop billing)');
  app.meta({ id: 'TC_CACC_191', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Daily Cashbook = Yes');
});
