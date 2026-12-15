// FE_RD_002: Sale Analysis report with Party-wise template and Summary / Detailed report type   (P2, Functional; was TC_CACC_034)
// Expected: Summary shows one row per party; Detailed shows bills; grand totals are equal; with a predefined template
//           selected the Criteria are disabled except All
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist (sale bills of several parties this month - existing data, nothing is created).
// Screen: Sale Report > Sale Analysis (/report/sale-analysis, SaleAnalysisReportComponent; backend/knowledge/sale.yaml).
// TODO live: the Duration / Template / Report Type control ids, the 'Party-wise' template caption, and how the grids
//            mark the grand total row were never recorded (best guesses below).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';
import { num } from '../../lib/outstandingSteps';

test('Sale Analysis by party template → Sale Analysis → Duration this month → Template Party-wise (Criteria disabled except All) → Report Type Summary: one row per party → Detailed: bills → grand totals equal',
  { tag: ['@FE_RD_002', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_002', createsData: false });
  const page = app.page;
  await rd.enterCompany(app);

  // 1-2. Report > Sale Analysis; Duration = this month
  await app.goto('/report/sale-analysis');
  await app.waitText('Sale Analysis');
  await app.sleep(3);
  const m = rd.thisMonth();
  await app.fill('#fromDate', m.from, { optional: true, note: `From ${m.from}` });      // TODO live: Duration control
  await app.fill('#toDate', m.to, { optional: true, note: `To ${m.to}` });

  // 3. Template = Party-wise -> the Criteria are disabled except All
  await app.select('#template, select[formcontrolname="template"]', 'Party-wise', { note: 'Template = Party-wise' });  // TODO live
  await app.sleep(2);
  const criteria = await page.locator('#criteriaFirst, #criteriaSecond, #criteriaThird, #criteriaFourth').evaluateAll((els) =>
    els.map((e) => ({ id: e.id, disabled: (e as HTMLSelectElement).disabled, value: ((e as HTMLSelectElement).selectedOptions[0]?.text || '').trim() })));
  await app.note(`Criteria with the predefined template: ${JSON.stringify(criteria)}`);
  for (const c of criteria) {
    if (!/^all$/i.test(c.value)) expect(c.disabled, `${c.id} (${c.value}) is disabled with a predefined template`).toBe(true);
  }

  // 4. Report Type = Summary -> one row per party
  await app.select('#reportType', 'Summary', { note: 'Report Type = Summary' });
  await app.click(rd.reportButton('OK'), { note: 'OK' });
  await app.sleep(6);
  await app.screenshot('FE_RD_002_summary');
  const summary = await gridRows(page);
  const parties = summary.filter((r) => !/total/i.test(r.join(' '))).map((r) => r[0]);
  expect(parties.length, 'Summary has rows').toBeGreaterThan(0);
  expect(new Set(parties).size, 'Summary shows one row per party').toBe(parties.length);
  const sumTotal = grandTotal(summary);

  // Report Type = Detailed -> bills
  await app.goto('/report/sale-analysis');
  await app.sleep(3);
  await app.fill('#fromDate', m.from, { optional: true });
  await app.fill('#toDate', m.to, { optional: true });
  await app.select('#template, select[formcontrolname="template"]', 'Party-wise');
  await app.select('#reportType', 'Detailed', { note: 'Report Type = Detailed' });
  await app.click(rd.reportButton('OK'), { note: 'OK' });
  await app.sleep(6);
  await app.screenshot('FE_RD_002_detailed');
  const detailed = await gridRows(page);
  expect(detailed.length, 'Detailed shows bill rows').toBeGreaterThan(parties.length);
  expect(grandTotal(detailed), 'grand totals of Summary and Detailed are equal').toBeCloseTo(sumTotal, 2);
});

/** Every drawn grid row as its cell texts (AG Grid). */
async function gridRows(page: import('@playwright/test').Page): Promise<string[][]> {
  return page.evaluate(() => [...document.querySelectorAll('.ag-root [role=row][row-index]')]
    .map((r) => [...r.querySelectorAll('[col-id]')].map((c) => ((c as HTMLElement).innerText || '').trim()))
    .filter((r) => r.some(Boolean)));
}

/** The last number of the grand total row (TODO live: the total column). */
function grandTotal(rows: string[][]): number {
  const t = rows.find((r) => /grand\s*total|^total$/i.test(r.join(' ')));
  if (!t) return NaN;
  const nums = t.filter((c) => /\d/.test(c));
  return num(nums[nums.length - 1]);
}
