// FE_RD_028: Import check only looks for '.mrg' anywhere in the file name   (P3, Edge)
// Expected: Both pass the client check (no invalid-format alert) and are posted to ImportCustomReportTemplate; .MRG upper
//           case is accepted
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Test data: QA_RD_bad.mrg.txt (text) and QA_RD_UPPER.MRG (copy of the real export, FE_RD_025).
// Sheet note: record the server answer for the bad file - it must not create a broken report. Imported rows
// ('QA_RD_bad', 'QA_RD_UPPER') are deleted again at the end.
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Import name check is "contains .mrg" → Sale → Import QA_RD_bad.mrg.txt → no invalid-format alert, posted → Import QA_RD_UPPER.MRG → no alert, posted, accepted',
  { tag: ['@FE_RD_028', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_028', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  const real = await rd.ensureExportFile(app);
  try {
    await rd.chooseType(app, 'Sale');
    // 1. the bad file
    const bad = rd.scratchFile(app, 'QA_RD_bad.mrg.txt', 'plain text, not a FastReport template');
    await app.watchRequests('ImportCustomReportTemplate');
    const m1 = await rd.importFile(app, bad);
    await app.note(`QA_RD_bad.mrg.txt: server/app answer "${m1}"`);
    expect(m1, 'no invalid-format alert').not.toContain('Invalid file format');
    await app.assertRequests('ImportCustomReportTemplate >= 1');
    // 2. upper-case extension, real content
    await rd.chooseType(app, 'Sale');
    const upper = rd.scratchFile(app, 'QA_RD_UPPER.MRG', fs.readFileSync(real));
    await app.watchRequests('ImportCustomReportTemplate');
    const m2 = await rd.importFile(app, upper);
    await app.note(`QA_RD_UPPER.MRG: answer "${m2}"`);
    expect(m2, 'no invalid-format alert for .MRG').not.toContain('Invalid file format');
    await app.assertRequests('ImportCustomReportTemplate >= 1');
    await rd.chooseType(app, 'Sale');
    const names = await rd.reportNames(page);
    await app.note(`Sale reports after the imports: ${names.join(', ')}`);
    await app.screenshot('FE_RD_028');
    expect(names, '.MRG upper case is accepted').toContain('QA_RD_UPPER');
  } finally {
    await app.cleanup(async () => {
      await rd.toDashboard(app);
      await rd.openDesigner(app);
      await rd.deleteIfThere(app, 'Sale', 'QA_RD_UPPER');
      await rd.deleteIfThere(app, 'Sale', 'QA_RD_bad');
    });
  }
});
