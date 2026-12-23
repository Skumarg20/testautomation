// TC_UTIL_082: SMS Notification > PDF
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, positive, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-16 (CODE-L sms-notification.component.ts:139-181, MrgHttpService.service.ts:721-741)
//   - Group: B. Exports and print from report and list screens
// Expected:
//   - New tab (popup) with a blob URL, Common/GetReportData 200, non-empty %PDF body
// Sources: sms-notification.component.ts:139-181
// FIXME: The PDF opens in a new tab (blob URL); the library has no popup / new-tab step and the shared library must not be changed
import { test, expect } from '../../lib/fixtures';

test('SMS Notification > PDF → PDF icon → new tab with a blob URL, Common/GetReportData 200, %PDF body', { tag: ['@TC_UTIL_082', '@p1', '@utilities'] }, async ({ app }) => {
  test.fixme(true, 'The PDF opens in a new tab (blob URL); the library has no popup / new-tab step and the shared library must not be changed');
  app.meta({ id: 'TC_UTIL_082', createsData: false });
  await app.useCompany('QA GST Chemist');
});
