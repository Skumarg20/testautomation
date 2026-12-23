// FE_RD_005: Closing the service-provider dialog returns to the dashboard without loading Report Designer   (P2, Negative)
// Expected: Browser navigates to /dashboard; Report Type list is never loaded
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Fresh tab = sessionStorage isSessionExpired removed. Close = Esc (as on Invoice Design, FE_ID_001 live).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Closing the password dialog goes to the dashboard → fresh tab → Report Designer → Only For Service Providers → close (Esc) without a password → /dashboard → GetInvoiceCustomReportTypeList never called',
  { tag: ['@FE_RD_005', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_005', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.forgetUnlock(page);

  await app.watchRequests('GetInvoiceCustomReportTypeList');
  await rd.gotoDesigner(app);
  await app.waitText(rd.GATE_TITLE);
  await app.assertVisible(rd.GATE_INPUT);
  // 2. close the dialog without a password (Esc; TODO live: also the window's x if it has one)
  await page.keyboard.press('Escape');
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
  await app.sleep(2);
  await app.assertRequests('GetInvoiceCustomReportTypeList == 0');
  expect(await rd.unlocked(page), 'the session is not unlocked').toBeNull();
  await app.screenshot('FE_RD_005');
});
