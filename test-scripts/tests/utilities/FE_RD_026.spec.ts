// FE_RD_026: Import an exported .mrg into another QA company and run it   (P1, Integration)
// Expected: Import succeeds, the page resets Report Type to the empty choice, and the report is listed under Sale named
//           'QA_RD_SaleDaily_export' (file name before the first dot); Preview shows QA Grocery data
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Precondition test-scripts/.auth/QA_RD_SaleDaily_export.mrg from FE_RD_025 (exported from QA GST Chemist when missing).
// Target company QA Grocery; the imported report is deleted again at the end.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const IMPORTED = 'QA_RD_SaleDaily_export';

test('Import a .mrg into another company and run it → QA Grocery → Report Designer → Sale → Import QA_RD_SaleDaily_export.mrg → success, Report Type reset → Sale lists QA_RD_SaleDaily_export → Preview shows QA Grocery data',
  { tag: ['@FE_RD_026', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_026', createsData: true });
  const page = app.page;
  await rd.enterCompany(app, rd.COMPANY);
  await rd.openDesigner(app);
  const file = await rd.ensureExportFile(app);

  // 1. QA Grocery; Report Designer; 2. Sale
  await rd.enterCompany(app, rd.OTHER_COMPANY);
  await rd.openDesigner(app);
  try {
    await rd.deleteIfThere(app, 'Sale', IMPORTED);
    await rd.chooseType(app, 'Sale');
    // 3. Import
    await app.watchRequests('ImportCustomReportTemplate');
    const msg = await rd.importFile(app, file);
    await app.note(`Import answer: "${msg}"`);
    await app.assertRequests('ImportCustomReportTemplate >= 1');
    expect(msg, 'import succeeds').toMatch(/success|import/i);
    const type = await page.locator(rd.REPORT_TYPE).first().inputValue();
    expect(type === '0' || type === '' || /select/i.test(await rd.shown(page, rd.REPORT_TYPE)), 'Report Type reset to the empty choice').toBe(true);
    // 4. Sale; Report list; Preview
    await rd.chooseType(app, 'Sale');
    expect(await rd.reportNames(page), 'listed under Sale by the file name before the first dot').toContain(IMPORTED);
    await rd.selectReport(app, IMPORTED);
    const text = await rd.previewSelected(app);
    await app.note(`Preview text (start): ${text.slice(0, 400)}`);
    expect(text, 'Preview shows QA Grocery data').toMatch(/QA Grocery/i);
    expect(text, 'not the data of the source company').not.toMatch(/QA GST Chemist/i);
  } finally {
    await app.cleanup(async () => {
      await rd.toDashboard(app);
      await rd.openDesigner(app);
      await rd.deleteIfThere(app, 'Sale', IMPORTED);
    });
  }
});
