// FE_RD_029: Imported report name is cut at the first dot of the file name   (P3, Edge)
// Expected: Report is listed as 'QA_RD'
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition: the exported design (FE_RD_025) copied as QA_RD.v2.final.mrg. The imported
// 'QA_RD' is deleted again at the end.
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Imported name cut at the first dot → Sale → Import QA_RD.v2.final.mrg → Report list shows QA_RD',
  { tag: ['@FE_RD_029', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_029', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  const real = await rd.ensureExportFile(app);
  try {
    await rd.deleteIfThere(app, 'Sale', 'QA_RD');
    await rd.chooseType(app, 'Sale');
    const file = rd.scratchFile(app, 'QA_RD.v2.final.mrg', fs.readFileSync(real));
    const msg = await rd.importFile(app, file);
    await app.note(`Import answer: "${msg}"`);
    await rd.chooseType(app, 'Sale');
    const names = await rd.reportNames(page);
    await app.screenshot('FE_RD_029');
    expect(names, "listed as 'QA_RD'").toContain('QA_RD');
    expect(names, 'not the whole file name').not.toContain('QA_RD.v2.final');
  } finally {
    await app.cleanup(async () => {
      await rd.toDashboard(app);
      await rd.openDesigner(app);
      await rd.deleteIfThere(app, 'Sale', 'QA_RD');
    });
  }
});
