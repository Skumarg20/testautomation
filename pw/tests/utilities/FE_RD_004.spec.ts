// FE_RD_004: Report Designer opens only after the service-provider password and then lists Report Types   (P1, Permission)
// Expected: Dialog titled 'Only For Service Providers' appears before the page is usable; after the correct password the
//           Report Type list is filled (Reports/GetInvoiceCustomReportTypeList for the selected company)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Fresh tab = sessionStorage isSessionExpired removed (shared with Invoice Design).
// Test data: service-provider password = the current date as yyyyMMdd (invoiceDesign.spPassword; MB_SP_PASSWORD overrides).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';
import { spPassword } from '../../lib/invoiceDesign';

test('Report Designer behind the service-provider password → fresh tab → Utilities & Tools > Report Designer (/setup/Customtemplate) → Only For Service Providers dialog → correct password + Enter → Report Type list filled from GetInvoiceCustomReportTypeList',
  { tag: ['@FE_RD_004', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_004', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.forgetUnlock(page);

  // 1. Utilities & Tools > Report Designer: the dialog comes before the page is usable
  await app.watchRequests('GetInvoiceCustomReportTypeList');
  await app.goto('/mb/utillity-menu');
  await app.sleep(3);
  await app.clickText('Report Designer', { exact: true, note: 'Utilities & Tools > Report Designer' });   // TODO live: tile caption
  await page.waitForURL(/\/setup\/Customtemplate/i, { timeout: 30000 });
  await app.waitText(rd.GATE_TITLE);
  await app.assertVisible(rd.GATE_INPUT);
  await app.screenshot('FE_RD_004_gate');
  await app.assertRequests('GetInvoiceCustomReportTypeList == 0');
  expect((await rd.reportTypes(page)).length, 'no Report Types loaded yet (at most the empty choice)').toBeLessThanOrEqual(1);

  // 2. correct password + Enter
  await rd.typeGate(app, spPassword());
  await app.assertNotVisible(rd.GATE_INPUT);
  expect(await rd.unlocked(page), 'the session is unlocked').toBe('true');

  // 3. Report Type drop-down is filled
  await app.assertRequests('GetInvoiceCustomReportTypeList >= 1');
  await expect.poll(async () => (await rd.reportTypes(page)).length, { timeout: 30000 }).toBeGreaterThan(1);
  await app.note(`Report Types: ${(await rd.reportTypes(page)).join(', ')}`);
  await app.screenshot('FE_RD_004');
});
