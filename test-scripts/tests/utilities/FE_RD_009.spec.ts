// FE_RD_009: Report Designer entry follows the plan add-on and the menu master row   (P3, Permission)
// Expected: Entry is hidden when the plan feature is disabled (Utilities & Tools hides plan-disabled entries)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// BLOCKED: needs a QA company on a plan without the 'Report Designer' add-on.
// CONFLICT (Summary): MenuMaster rows 487135488 'Report Designer' and 155572722 '_Report Designer' are isactive 0 in the
// live registry snapshot, yet masters_admin.yaml lists the entry - the visibility rule is unclear.
// TODO live: name of a QA company without the add-on (QA_NO_RD_COMPANY below is a placeholder).
import { test } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const QA_NO_RD_COMPANY = 'QA Billing General';   // TODO live: a QA company whose plan has no Report Designer add-on

test('Report Designer follows the plan add-on → QA company without the Report Designer add-on → Utilities & Tools → Report Designer entry hidden',
  { tag: ['@FE_RD_009', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  test.skip(true, 'Blocked: QA company on a plan without the Report Designer add-on needed');
  app.meta({ id: 'FE_RD_009', createsData: false });
  await rd.enterCompany(app, QA_NO_RD_COMPANY);
  await app.goto('/mb/utillity-menu');
  await app.sleep(3);
  await app.screenshot('FE_RD_009');
  await app.assertNoText('Report Designer');
});
