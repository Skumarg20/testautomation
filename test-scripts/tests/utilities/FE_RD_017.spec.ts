// FE_RD_017: Two users edit the same custom report: last save wins   (P2, Edge)
// Expected: Only B's layout remains (update by linkid, no version or lock check in InsertUpdate)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// BLOCKED: second test user needed. Test data: A adds Party GSTIN; B adds Item Name. Company QA GST Chemist.
// TODO live: second signed-in context for user B; field names 'Party GSTIN' / 'Item Name' in the Data tree.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

test('Last save wins on one custom report → A and B open QA_RD_SaleDaily → A adds Party GSTIN, saves → B (opened before) adds Item Name, saves → reopen: only B\'s layout (Item Name, no Party GSTIN)',
  { tag: ['@FE_RD_017', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed');
  app.meta({ id: 'FE_RD_017', createsData: true });
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);
  // user A (this session)
  let fr = await rd.openReport(app, rd.SALE_REPORT);
  await rd.addFields(app, fr, ['Party GSTIN']);
  await rd.saveDesign(app);
  // user B (TODO live: B's own browser context, designer opened BEFORE A saved)
  fr = await rd.openReport(app, rd.SALE_REPORT);
  await rd.addFields(app, fr, ['Item Name']);
  await rd.saveDesign(app);
  await rd.reopen(app, 'Sale');
  fr = await rd.openReport(app, rd.SALE_REPORT);
  expect(await rd.designHas(fr, 'Item Name'), "B's field is there").toBe(true);
  expect(await rd.designHas(fr, 'Party GSTIN'), "A's field is gone (last save wins)").toBe(false);
});
