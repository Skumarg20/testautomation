// FE_RD_006: A wrong service-provider password does not unlock Report Designer   (P2, Negative)
// Expected: The dialog does not return success, so Report Type data is not loaded (BindDropdown runs only on status true)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Test data: password 12345678 (wrong). The rejection text is not in the KB: recorded in the step log.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Wrong password does not unlock Report Designer → fresh tab → Report Designer → type 12345678 + Enter → no success: session not unlocked, GetInvoiceCustomReportTypeList not called, Report Type empty',
  { tag: ['@FE_RD_006', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_006', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.forgetUnlock(page);

  await app.watchRequests('GetInvoiceCustomReportTypeList');
  await rd.gotoDesigner(app);
  await app.waitText(rd.GATE_TITLE);
  const t0 = await rd.now(app);
  await rd.typeGate(app, '12345678');
  const msg = await rd.messagesSince(app, t0);
  await app.note(`Wrong password: the app showed "${msg || '(nothing)'}"`);
  await app.screenshot('FE_RD_006');
  expect(await rd.unlocked(page), 'a wrong password must not unlock the session').toBeNull();
  await app.assertRequests('GetInvoiceCustomReportTypeList == 0');
  expect((await rd.reportTypes(page).catch(() => [] as string[])).length, 'Report Type data not loaded').toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
});
