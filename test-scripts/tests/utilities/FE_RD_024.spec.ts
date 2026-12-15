// FE_RD_024: Delete and save of a custom report are logged in the audit trail   (P3, Integration)
// Expected: Entries for the save and delete are written (AuditTrail via UserActivity.Save)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. QA_RD_Audit is made and deleted by the test.
// Sheet note: whether User Log Book shows template rows is not verified. TODO live: User Log Book columns / filter ids.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const NAME = 'QA_RD_Audit';

test('Report save and delete are in the log book → Report Designer: save QA_RD_Audit → delete it → Accounts Report > Misc. Report > User Log Book (/support/user-activity) today → entries for the save and the delete',
  { tag: ['@FE_RD_024', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_024', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.deleteIfThere(app, 'Sale', NAME);
  // 1. save, then delete
  const fr = await rd.createNew(app, NAME);
  await rd.addFields(app, fr, ['Bill No']);
  await rd.saveDesign(app);
  await rd.reopen(app, 'Sale');
  await rd.selectReport(app, NAME);
  await rd.deleteSelected(app, 'Yes');

  // 2. User Log Book for today
  await rd.toDashboard(app);
  await app.goto('/support/user-activity');
  await app.sleep(5);
  await app.fill('input#SearchBox >> visible=true', NAME, { optional: true, note: `Search ${NAME}` });
  await app.sleep(3);
  await app.screenshot('FE_RD_024');
  const rows = (await page.locator('[role=row]').allInnerTexts()).filter((r) => r.includes(NAME));
  await app.note(`Log Book rows of ${NAME}: ${JSON.stringify(rows).slice(0, 600)}`);
  expect(rows.some((r) => /save|insert|add|creat/i.test(r)), 'an entry for the save').toBe(true);
  expect(rows.some((r) => /delet/i.test(r)), 'an entry for the delete').toBe(true);
});
