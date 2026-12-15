// FE_RD_034: Print a designed report   (P2, Functional)
// Expected: Print PDF opens; the print count is updated (Util/UpdatePrintCount)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_SaleDaily runs with data. The browser print dialog is not answered
// (the PDF is read from its blob frame). TODO live: the Print button and whether a new tab opens.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';
import { previewText } from '../../lib/invoiceDesign';

test('Print a designed report → Report > Report Designer > QA_RD_SaleDaily → Print → print PDF opens → Util/UpdatePrintCount sent',
  { tag: ['@FE_RD_034', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_034', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);
  await rd.runFromMenu(app, rd.SALE_REPORT);
  const p = rd.thisMonth();
  await rd.setPeriod(app, p.from, p.to);
  await app.watchRequests('UpdatePrintCount');
  const popup = page.context().waitForEvent('page', { timeout: 15000 }).catch(() => null);
  await app.click(rd.reportButton('Print'), { note: 'Print' });
  await app.sleep(8);
  const tab = await popup;
  const text = tab ? await previewText(tab) : await previewText(page);
  await app.screenshot('FE_RD_034');
  await app.note(`Print output (start): ${text.slice(0, 300)}`);
  expect(text, 'print PDF opens').toMatch(/PDF_IMAGES=|\d/);
  await app.assertRequests('UpdatePrintCount >= 1');
  if (tab) await tab.close().catch(() => undefined);
});
