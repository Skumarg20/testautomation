// FE_RD_011: Edit a saved custom report and the change persists after reopening   (P1, Functional)
// Expected: Designer reloads QA_RD_SaleDaily with the added total; Preview shows the total
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_SaleDaily (FE_RD_010; made when missing). The total is a Text object
// '[Total of Bill Amount]' added to the summary band (FastReport: Data > Totals > New Total, TODO live).
// TODO live: how a Total is added in this online designer (menu / ids), band 'ReportSummary1' (may need Report > Bands).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';
import { num } from '../../lib/outstandingSteps';

const TOTAL = 'TotalBillAmount';

test('Edit a saved custom report → Report Type Sale → QA_RD_SaleDaily → add a total of Bill Amount to the summary band → Save → leave and reopen QA_RD_SaleDaily: total still there → Preview shows the total',
  { tag: ['@FE_RD_011', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_011', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);

  // 1-3. open, add the total (Data panel > Totals: new total over Bill Amount, then dragged into the summary band), save
  let fr = await rd.openReport(app, rd.SALE_REPORT);
  if (!(await rd.designHas(fr, TOTAL))) {
    await rd.expandDataTree(app, fr);
    // TODO live: the 'New Total' command of the Data panel's Totals node and its dialog fields
    await fr.locator('.data-pane .fr-tree-view__node__content', { hasText: 'Totals' }).first().click({ button: 'right' });
    await fr.getByText('New Total', { exact: false }).first().click();
    await app.sleep(1.5);
    await fr.locator('input[name="Name"], input[placeholder*="Name"]').first().fill(TOTAL);
    await fr.locator('select').filter({ hasText: 'Bill' }).first().selectOption({ label: (await fr.locator('select option').allTextContents()).find((o) => rd.norm(o).includes('billamount')) ?? '' });
    await fr.getByRole('button', { name: /ok/i }).first().click();
    await app.sleep(1.5);
    await rd.addFields(app, fr, [TOTAL], rd.SUMMARY_BAND);
  }
  expect(await rd.designHas(fr, TOTAL), 'the total is on the design').toBe(true);
  await rd.saveDesign(app);

  // 4. leave, reopen Report Designer, QA_RD_SaleDaily again
  await rd.reopen(app, 'Sale');
  fr = await rd.openReport(app, rd.SALE_REPORT);
  expect(await rd.designHas(fr, TOTAL), 'the designer reloads the report with the added total').toBe(true);

  // 5. Preview shows the total
  await rd.reopen(app, 'Sale');
  await rd.selectReport(app, rd.SALE_REPORT);
  const text = await rd.previewSelected(app);
  await app.note(`Preview text (start): ${text.slice(0, 400)}`);
  const amounts = (text.match(/\d[\d,]*\.\d{2}/g) ?? []).map(num);
  expect(amounts.length, 'the preview shows amounts').toBeGreaterThan(0);
  // the total is the largest amount and equals the sum of the bill rows (TODO live: read the rows by column)
  const total = Math.max(...amounts);
  const rows = [...amounts];
  rows.splice(rows.indexOf(total), 1);
  expect(total, 'Preview shows the total = the sum of the Bill Amount rows').toBeCloseTo(rows.reduce((a, b) => a + b, 0), 2);
  void page;
});
