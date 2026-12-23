// TC_UTIL_085: Export matches screen on one report with rows owned by the test (e.g. Ledger report of the test's own ledger, Outstanding of its own party)
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, consistency, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-19 (Edge checklist "export matches screen"; KB jira_vectordb.csv#42823243 (MBC-13152), #f13d21fc (MB-037757))
//   - Group: B. Exports and print from report and list screens
// Expected:
//   - Excel row count = grid row count **for the whole dataset** (scroll past the first page) and the totals are equal
// Sources: MBC-13152, MB-037757
// FIXME: The library cannot parse the downloaded Excel to count rows / totals
import { test, expect } from '../../lib/fixtures';

test('Export matches screen → ledger report of a QA ledger → Excel → row count and totals equal the whole grid', { tag: ['@TC_UTIL_085', '@p1', '@utilities'] }, async ({ app }) => {
  test.fixme(true, 'The library cannot parse the downloaded Excel to count rows / totals');
  app.meta({ id: 'TC_UTIL_085', createsData: false });
  await app.useCompany('QA GST Chemist');
});
