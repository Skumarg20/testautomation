// TC_UTIL_087: Generic report export with no rows (period with no data, e.g. a future month)
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, negative, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-21 (CODE-L sharedexportimport.ts:96-101)
//   - Group: B. Exports and print from report and list screens
// Expected:
//   - Warning toast "Exporting data not found !" and no download
// Sources: sharedexportimport.ts:96-101
// FIXME: No recorded report that uses the shared export component (sharedexportimport) with recorded period fields; the toast text is known (sharedexportimport.ts:96-101) but the screen steps are not
import { test, expect } from '../../lib/fixtures';

test('Export with no rows → generic report for a future month → Excel → "Exporting data not found !" and no download', { tag: ['@TC_UTIL_087', '@p1', '@utilities'] }, async ({ app }) => {
  test.fixme(true, 'No recorded report that uses the shared export component (sharedexportimport) with recorded period fields; the toast text is known (sharedexportimport.ts:96-101) but the screen steps are not');
  app.meta({ id: 'TC_UTIL_087', createsData: false });
  await app.useCompany('QA GST Chemist');
});
