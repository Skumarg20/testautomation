// TC_UTIL_091: Print icon on a report
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, positive, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-25 (KB #a97722d2, #2964ffb7; CODE-L sharedexportimport.html:90, sharedexportimport.ts:144-150)
//   - Group: B. Exports and print from report and list screens
// Expected:
//   - Opens the PDF/print view (new tab or print configuration). The test asserts the popup and its PDF and never sends to a printer
// Sources: sharedexportimport.html:90, sharedexportimport.ts:144-150
// FIXME: The print view opens as a popup / new tab; the library has no popup step
import { test, expect } from '../../lib/fixtures';

test('Print icon on a report → Print → PDF / print view opens, never sent to a printer', { tag: ['@TC_UTIL_091', '@p1', '@utilities'] }, async ({ app }) => {
  test.fixme(true, 'The print view opens as a popup / new tab; the library has no popup step');
  app.meta({ id: 'TC_UTIL_091', createsData: false });
  await app.useCompany('QA GST Chemist');
});
