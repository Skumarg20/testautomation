// TC_UTIL_070: API returns more than 4 notifications
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, boundary, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-04 (KB onedrive_processed_data.csv#c7745bb1 §3a; CODE-L homelayout.component.ts:2302, :2320)
//   - Group: A. Notification bell
// Expected:
//   - Dropdown lists exactly 4 (first 4 by month, newest first). KB says the rest scroll; the code has no scroll for type 1 (see K2)
// Sources: homelayout.component.ts:2302, :2320
// FIXME: The notification bell / badge selectors of the header are not recorded in any spec or knowledge file; needs more than 4 notifications for the login (cannot be created: admin-only Create Notification)
import { test, expect } from '../../lib/fixtures';

test('More than 4 notifications → bell dropdown → exactly 4 listed, newest first', { tag: ['@TC_UTIL_070', '@p1', '@utilities'] }, async ({ app }) => {
  test.fixme(true, 'The notification bell / badge selectors of the header are not recorded in any spec or knowledge file; needs more than 4 notifications for the login (cannot be created: admin-only Create Notification)');
  app.meta({ id: 'TC_UTIL_070', createsData: false });
  await app.useCompany('QA GST Chemist');
});
