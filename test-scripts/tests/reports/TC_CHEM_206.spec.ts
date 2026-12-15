// TC_CHEM_206: Regression MBC-2728: Schedule H and H1 reports honour the date filter and differ from each other
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:chemist, trade:pharma, schedule-h, schedule-h1, reports, regression
// Preconditions:
//   - Data: Schedule H sale yesterday, Schedule H1 sale today
//   - Manual steps: Schedule H Report and Schedule H1 Report with date = today
//   - KB: jira:MBC-2728 ('Date filter is not working in schedule H and H1 report, and in both reports data showing same'; Done); ReportFields.cs ScheduleH 5003, ScheduleH1 5002
// Expected:
//   - Schedule H report (today) is empty; Schedule H1 report (today) shows today's H1 sale only
// Sources:
//   - jira:MBC-2728; ReportFields.cs ScheduleH 5003, ScheduleH1 5002
//   - registry menu 707442216 /report/narcotic/n-scheduleh1
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Regression MBC-2728: Schedule H and H1 reports honour the date filter and differ → in QA GST Chemist → Schedule H Report date = today → empty → Schedule H1 Report date = today → only today\'s H1 sale', { tag: ['@TC_CHEM_206', '@p1', '@reports'] }, async ({ app }) => {
  test.fixme(true, 'Needs a Schedule H sale dated yesterday and a Schedule H1 sale today; no QA company has a Schedule H1 item and the back-dated Schedule H sale is not prepared.');
  app.meta({ id: 'TC_CHEM_206', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/narcotic/n-scheduleh1');
  await app.waitText('Schedule H1');
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  await app.click('#btn-Ok', { insideModal: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
