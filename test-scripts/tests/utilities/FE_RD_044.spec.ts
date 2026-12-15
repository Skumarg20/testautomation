// FE_RD_044: Unticked columns stay unticked when a saved Sales Analysis template is reopened   (P2, Functional)
// Expected: Only the 3 saved columns are ticked; unticked ones stay unticked (regression jira:MBC-18877)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_SA_Untick saved with 3 of 6 columns ticked (made when missing: the first
// 6 columns of the designer list, the first 3 ticked).
// TODO live: the designer's template picker (#drpSelectTemplate assumed) and the column list markup.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const NAME = 'QA_RD_SA_Untick';
const PICKER = '#drpSelectTemplate, select[formcontrolname="template"]';

test('Saved Sales Analysis ticks are kept → template designer → select QA_RD_SA_Untick (3 of 6 ticked) → only the 3 saved columns ticked, the other 3 unticked',
  { tag: ['@FE_RD_044', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_044', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.openSalesAnalysisDesigner(app);
  const cols = (await rd.designerColumns(page)).slice(0, 6);
  expect(cols.length, 'the designer offers at least 6 columns').toBe(6);
  const on = cols.slice(0, 3);
  const off = cols.slice(3);
  if (!(await rd.selectTexts(page, PICKER).catch(() => [] as string[])).includes(NAME)) {
    await app.note(`Precondition: ${NAME} is missing - saving it with ${on.join(', ')} ticked and ${off.join(', ')} unticked`);
    await rd.tickColumns(app, on);
    for (const c of off) if (await page.locator(rd.columnTick(c)).isChecked().catch(() => false)) await app.click(rd.columnTick(c), { note: `Untick ${c}` });
    await app.fill(rd.TEMPLATE_NAME, NAME);
    await app.click(rd.SAVE_TEMPLATE, { note: 'Save Template' });
    await app.sleep(5);
    await rd.openSalesAnalysisDesigner(app);
  }
  // 1-2. designer, select the template
  await app.select(PICKER, NAME, { note: `Template ${NAME}` });
  await app.sleep(3);
  const ticked = await rd.tickedInOrder(page);
  await app.note(`Ticked after reopen: ${ticked.join(', ')}`);
  await app.screenshot('FE_RD_044');
  expect(ticked.length, 'only the 3 saved columns are ticked').toBe(3);
  for (const c of off) expect(ticked, `${c} stays unticked`).not.toContain(c);
});
