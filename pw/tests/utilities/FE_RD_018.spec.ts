// FE_RD_018: Preview a saved custom report from Report Designer   (P1, Functional)
// Expected: A 'Custom Report preview' window (Htmlprint) opens with the report rendered for QA GST Chemist data
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist (sale bills this month: existing data). Precondition QA_RD_SaleDaily (made when missing).
// TODO live: the preview window title text and whether it shows HTML or a PDF (previewText reads both).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Preview a saved custom report → Report Type Sale → QA_RD_SaleDaily → Preview → Custom Report preview window renders QA GST Chemist data',
  { tag: ['@FE_RD_018', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_018', createsData: false });
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);
  await rd.selectReport(app, rd.SALE_REPORT);
  const text = await rd.previewSelected(app);
  await app.waitText('Custom Report', { note: "'Custom Report preview' window" });
  await app.note(`Preview text (start): ${text.slice(0, 400)}`);
  expect(text, 'rendered for QA GST Chemist').toMatch(/QA GST Chemist/i);
  expect(text, 'the report shows bill data').toMatch(/\d[\d,]*\.\d{2}/);
});
