// TC_UTIL_073: Opening the bell does not clear the count
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, negative, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-07 (KB #c7745bb1 §2 note)
//   - Group: A. Notification bell
// Expected:
//   - Badge unchanged after open and close
// Sources: NE-07 (KB #c7745bb1)
// FIXME: The notification bell / badge selectors of the header are not recorded in any spec or knowledge file
import { test, expect } from '../../lib/fixtures';

test('Opening the bell keeps the count → read badge → open bell → close → badge unchanged', { tag: ['@TC_UTIL_073', '@p1', '@utilities'] }, async ({ app }) => {
  test.fixme(true, 'The notification bell / badge selectors of the header are not recorded in any spec or knowledge file');
  app.meta({ id: 'TC_UTIL_073', createsData: false });
  await app.useCompany('QA GST Chemist');
});
