// FE_RD_030: Run a designed report from the Report menu with a date range   (P1, Integration)
// Expected: Custom report window (Custompreview) opens for that report; Preview renders a PDF with only bills of the chosen period
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist (sale bills on several dates this month: existing data). Precondition QA_RD_SaleDaily.
// Test data: From = 1st of this month, To = today.
// TODO live: Report menu path, From/To ids and date format of the custom report window (reportDesignerSteps.runFromMenu / setPeriod).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

/** every dd-mm-yyyy / dd/mm/yyyy date in a text, as yyyymmdd numbers */
const datesIn = (t: string) => [...t.matchAll(/\b(\d{2})[-/](\d{2})[-/](\d{4})\b/g)].map((m) => Number(m[3] + m[2] + m[1]));

test('Run a designed report for a period → Report > Report Designer > QA_RD_SaleDaily → custom report window → From 1st of this month, To today → Preview → PDF with only bills of that period',
  { tag: ['@FE_RD_030', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_030', createsData: false });
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);

  await rd.runFromMenu(app, rd.SALE_REPORT);
  await app.assertText(rd.SALE_REPORT, { note: 'the custom report window is for QA_RD_SaleDaily' });
  const p = rd.thisMonth();
  await rd.setPeriod(app, p.from, p.to);
  const text = await rd.runPreview(app);
  expect(text, 'Preview renders a PDF').toMatch(/PDF_IMAGES=|\d/);
  const lo = Number(p.from.split('/').reverse().join(''));
  const hi = Number(p.to.split('/').reverse().join(''));
  const dates = datesIn(text);
  await app.note(`Dates in the preview: ${dates.join(', ')}`);
  expect(dates.length, 'the preview lists bills').toBeGreaterThan(0);
  expect(dates.filter((d) => d < lo || d > hi), 'only bills of the chosen period').toEqual([]);
});
