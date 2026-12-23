// TC_UTIL_069: Badge count equals the unread type 0/1 items from GET notification/NotificationList?isForDashboard=true captured on the same load
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, consistency, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-03 (CODE-L homelayout.component.ts:2315-2319, :498-511)
//   - Group: A. Notification bell
// Expected:
//   - badge == count(type in (0,1) and isRead == 0) (plus unread SignalR items in localStorage)
// Sources: homelayout.component.ts:2315-2319
// FIXME: The notification bell / badge selectors of the header are not recorded in any spec or knowledge file; the library cannot read a response body to count unread items (watchRequests only counts calls)
import { test, expect } from '../../lib/fixtures';

test('Badge count matches the API → dashboard load → badge = unread type 0/1 items of GET notification/NotificationList?isForDashboard=true', { tag: ['@TC_UTIL_069', '@p1', '@utilities'] }, async ({ app }) => {
  test.fixme(true, 'The notification bell / badge selectors of the header are not recorded in any spec or knowledge file; the library cannot read a response body to count unread items (watchRequests only counts calls)');
  app.meta({ id: 'TC_UTIL_069', createsData: false });
  await app.useCompany('QA GST Chemist');
});
