// FE_RD_014: Two custom reports with the same name in the same Report Type   (P2, Edge)
// Expected: No duplicate check exists for custom reports: a second QA_RD_SaleDaily row is created (new guid/linkid on every save)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_SaleDaily exists (made when missing). Possible defect (sheet): the two
// cannot be told apart. Clean-up: the extra copy is deleted again so exactly one QA_RD_SaleDaily stays.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Duplicate custom report name accepted → QA_RD_SaleDaily exists under Sale → Create New → name QA_RD_SaleDaily → one field → Save → Report list holds QA_RD_SaleDaily twice',
  { tag: ['@FE_RD_014', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_014', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);
  const before = (await rd.reportNames(page)).filter((n) => n === rd.SALE_REPORT).length;

  const fr = await rd.createNew(app, rd.SALE_REPORT);
  await rd.addFields(app, fr, ['Bill No']);
  await rd.saveDesign(app);
  await rd.reopen(app, 'Sale');
  const after = (await rd.reportNames(page)).filter((n) => n === rd.SALE_REPORT).length;
  await app.screenshot('FE_RD_014');
  expect(after, 'a second QA_RD_SaleDaily row is created (no duplicate check)').toBe(before + 1);

  // clean-up: delete the copy just made (the last QA_RD_SaleDaily option = the newest linkid; TODO live: list order)
  await app.cleanup(async () => {
    const opts = page.locator(rd.REPORT).first().locator('option');
    const values = await opts.evaluateAll((os) => os.map((o) => ({ v: (o as HTMLOptionElement).value, t: (o.textContent || '').trim() })));
    const copies = values.filter((o) => o.t === rd.SALE_REPORT);
    if (copies.length > 1) {
      await page.locator(rd.REPORT).first().selectOption(copies[copies.length - 1].v);
      await app.sleep(3);
      await rd.deleteSelected(app, 'Yes');
    }
  });
});
