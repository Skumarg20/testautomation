// TC_UTIL_081: SMS Notification > Excel
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, positive, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-15 (CODE-L sms-notification.component.ts:183-237, MrgHttpService.service.ts:744-786; KB #80743db4)
//   - Group: B. Exports and print from report and list screens
//   - The Excel icon selector a[@title="Excel"] is the shared report header one (seen in GSTR-1); file content vs grid rows is not compared (the library does not parse .xls)
// Expected:
//   - POST Common/GetReporExceltData 200, download SMS Notification.xls, HTML table rows equal the grid rows (Date, SendTo, NotificationType, Content, Unit)
// Sources: backend/knowledge/extra/masters_c.yaml SMS Notification (Export Excel); code-kb SmsNotificationComponent (exportexcel -> exceldownload); TC_GST_018 (a[@title="Excel"] of the shared report header)
import { test, expect } from '../../lib/fixtures';

test('SMS Notification > Excel → QA GST Chemist → /support/sms-notification → Excel icon → file "SMS Notification" downloads', { tag: ['@TC_UTIL_081', '@p1', '@utilities'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_081', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.goto('/support/sms-notification');
  await app.waitText('SMS Notification');
  await app.sleep(3);
  await app.download('xpath=//a[@title="Excel"]', 'SMS Notification');
  await app.screenshot('TC_UTIL_081');
  await app.cleanup(async () => {
    await app.goto('/dashboard');
  });
});
