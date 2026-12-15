// TC_UTIL_080: SMS Notification report opens from Reports > Management Report > SMS Notification and by /support/sms-notification
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, positive, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-14 (KB careportal_enriched_v5.csv#80743db4; CODE-L sms-notification.html:5-12, sms-notification.component.ts:31-37. KB column names differ (K4))
//   - Group: B. Exports and print from report and list screens
//   - Opened by URL; the menu path Reports > Management Report > SMS Notification and the books-year date label are not asserted (no recorded selectors)
// Expected:
//   - Heading SMS Notification, date label = books year, grid columns Show Use Date, Mobile No, Module Name, Message, No of SMS
// Sources: backend/knowledge/extra/masters_c.yaml SMS Notification (route, grid columns); code-kb SmsNotificationComponent
import { test, expect } from '../../lib/fixtures';

test('SMS Notification report opens → QA GST Chemist → /support/sms-notification → heading SMS Notification and columns Show Use Date, Mobile No, Module Name, Message, No of SMS', { tag: ['@TC_UTIL_080', '@p1', '@utilities'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_080', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.goto('/support/sms-notification');
  await app.waitText('SMS Notification');
  await app.sleep(3);
  await app.assertText('Show Use Date');
  await app.assertText('Mobile No');
  await app.assertText('Module Name');
  await app.assertText('Message');
  await app.assertText('No of SMS');
  await app.screenshot('TC_UTIL_080');
  await app.cleanup(async () => {
    await app.goto('/dashboard');
  });
});
