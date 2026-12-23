// FE_OS_056: Edit Outstanding is not offered when the setting is No   (P3, Permission; was TC_CACC_055)
// Expected: the Edit Outstanding option is not available
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; Control Room 'Edit Outstanding' (4448) = No (the QA baseline; put back if it was not).
// TODO live: the sheet says 'Data Management menu'; backend/knowledge/masters_admin.yaml lists Edit Outstanding on the Utilities & Tools page
// (/mb/utillity-menu) - confirm where the menu entry lives. Menu gating code was not found (sheet note); the route is not protected.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Edit Outstanding hidden when off → Control Room Edit Outstanding = No → Data Management / Utilities & Tools menu → no Edit Outstanding entry',
  { tag: ['@FE_OS_056', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_056', createsData: false });
  await app.useCompany(os.COMPANY);
  // live 18-Dec-2026: the Control Room shows this row with no readable label (a number), so it is named by its control id
  await app.ensureSetting('ddl4448 = No');   // 'Edit Outstanding' (4448)
  const shown = await rs.utilityEntryShown(app, 'Edit Outstanding');
  await app.screenshot('FE_OS_056');
  expect(shown, 'Edit Outstanding is not offered').toBe(false);
  await rs.home(app);
});
