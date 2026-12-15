// FE_RD_010: Create a new custom report through Create New and save it in the designer   (P1, Functional)
// Expected: Create New opens the name popup and then the designer for a new report; after save QA_RD_SaleDaily is
//           listed under Report for Report Type Sale
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition 'no report named QA_RD_SaleDaily': a run-unique QA_RD_SaleDaily_<ddHHmmss> is
// created (the fixed name is kept by the other cases as their precondition); it is deleted again at the end.
// Sheet note: Home/SaveDesignedReport is a stub - verify the row really persists (re-listed after leaving the page).
// TODO live: Data tree names of Bill No / Bill Date / Party Name / Bill Amount; band 'Data1' of a new report.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Create a custom report → Report Designer → Report Type Sale → Report Create New → name popup → QA_RD_SaleDaily → designer: Bill No, Bill Date, Party Name, Bill Amount into the data band → Save → reopen: listed under Sale',
  { tag: ['@FE_RD_010', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_010', createsData: true });
  const page = app.page;
  const name = rd.freshName(rd.SALE_REPORT);
  await rd.enterCompany(app);
  try {
    await rd.openDesigner(app);
    // 1-2. Report Type = Sale; Report = Create New -> the name popup
    await rd.chooseType(app, 'Sale');
    await rd.startCreateNew(app);
    await app.assertVisible(rd.NAME_BOX, { note: 'Create New opens the name popup' });
    // 3. name + confirm -> the designer of a new report
    await page.locator(rd.NAME_BOX).fill(name);
    await page.locator('ngb-modal-window #btn-Save').click();
    await app.sleep(8);
    const { designer } = await import('../../lib/invoiceDesign');
    const fr = await designer(page);
    // 4. the four fields into the data band
    await rd.addFields(app, fr, rd.SALE_FIELDS);
    for (const f of rd.SALE_FIELDS) expect(await rd.designHas(fr, f), `${f} is on the design`).toBe(true);
    // 5. save
    await rd.saveDesign(app);
    // 6. Report Type = Sale again; Report list
    await rd.reopen(app, 'Sale');
    await app.screenshot('FE_RD_010');
    expect(await rd.reportNames(page), `${name} is listed under Sale`).toContain(name);
  } finally {
    await app.cleanup(async () => {
      await rd.toDashboard(app);
      await rd.openDesigner(app);
      await rd.deleteIfThere(app, 'Sale', name);
    });
  }
});
