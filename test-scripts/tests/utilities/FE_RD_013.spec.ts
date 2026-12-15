// FE_RD_013: Report names with Unicode and special characters are saved as typed   (P3, Edge)
// Expected: Report is listed with the same name (Customreports.templatename is nvarchar)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Test data: QA_RD_बिक्री & Co/2026 (fixed: the case is about this exact name); it is deleted
// again at the end. Sheet note: the length limit is not known - recorded (the name box maxlength) in the step log.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const NAME = 'QA_RD_बिक्री & Co/2026';

test('Unicode / special name kept → Report Type Sale → Create New → name QA_RD_बिक्री & Co/2026 → one field → Save → Report list shows exactly QA_RD_बिक्री & Co/2026',
  { tag: ['@FE_RD_013', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_013', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  try {
    await rd.openDesigner(app);
    await rd.deleteIfThere(app, 'Sale', NAME);          // left by an earlier run
    await rd.chooseType(app, 'Sale');
    await rd.startCreateNew(app);
    await app.note(`Name box maxlength: ${await page.locator(rd.NAME_BOX).getAttribute('maxlength') ?? '(none)'}`);
    await page.locator(rd.NAME_BOX).fill(NAME);
    await page.locator('ngb-modal-window #btn-Save').click();
    await app.sleep(8);
    const { designer } = await import('../../lib/invoiceDesign');
    const fr = await designer(page);
    await rd.addFields(app, fr, ['Bill No']);
    await rd.saveDesign(app);
    await rd.reopen(app, 'Sale');
    await app.screenshot('FE_RD_013');
    expect(await rd.reportNames(page), 'listed with the same name').toContain(NAME);
  } finally {
    await app.cleanup(async () => {
      await rd.toDashboard(app);
      await rd.openDesigner(app);
      await rd.deleteIfThere(app, 'Sale', NAME);
    });
  }
});
