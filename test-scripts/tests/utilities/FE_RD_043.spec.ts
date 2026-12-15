// FE_RD_043: Day Book custom design keeps Cost and MRP after save   (P1, Functional)
// Expected: Cost and MRP columns are shown with values after save and on reload
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist (sale bills today: existing data). Template QA_RD_DayBook (fixed name; reused when it exists).
// Screens: Day Book /report/daybook/db-default; template editor /report/templatedaybook (ReportTemplateDayBook, grid
// stockTemplGrid); jira MBC-18372 / MBC-17550. TODO live: the button that opens the editor and the template picker
// (select-daybook-template, #drpSelectTemplate).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const NAME = 'QA_RD_DayBook';
const PICKER = '#drpSelectTemplate';

async function columnHasValues(page: import('@playwright/test').Page, caption: string): Promise<boolean> {
  return page.evaluate((cap) => {
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((h) => ((h as HTMLElement).innerText || '').trim().toLowerCase() === cap.toLowerCase());
    if (!head) return false;
    const id = head.getAttribute('col-id');
    return [...document.querySelectorAll(`[role=row] [col-id="${id}"]`)].some((c) => /\d/.test((c as HTMLElement).innerText || ''));
  }, caption);
}

test('Day Book design keeps Cost and MRP → Report > Accounts > Day Book → template editor → add Cost and MRP → name QA_RD_DayBook → Save → Day Book shows Cost and MRP with values → reopen Day Book with QA_RD_DayBook: still shown with values',
  { tag: ['@FE_RD_043', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_043', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  // 1. Day Book
  await rd.toDashboard(app);
  await app.goto('/report/daybook/db-default');
  await app.waitText('Day Book');
  await app.sleep(4);
  if (!(await rd.selectTexts(page, PICKER).catch(() => [] as string[])).includes(NAME)) {
    // 2. the template editor
    await app.click(rd.reportButton('Custom Design'), { note: 'Open the template editor (/templatedaybook)' });   // TODO live
    await page.waitForURL(/templatedaybook/i, { timeout: 30000 });
    await app.sleep(3);
    // 3. Cost and MRP; name; Save
    await rd.tickColumns(app, ['Cost', 'MRP']);
    await app.fill(rd.TEMPLATE_NAME, NAME, { note: `Template name ${NAME}` });
    await app.click(rd.SAVE_TEMPLATE, { note: 'Save' });
    await app.sleep(5);
  } else {
    await app.select(PICKER, NAME, { note: `Template ${NAME}` });
    await app.sleep(4);
  }
  expect(await columnHasValues(page, 'Cost'), 'Cost is shown with values after save').toBe(true);
  expect(await columnHasValues(page, 'MRP'), 'MRP is shown with values after save').toBe(true);

  // 4. reload Day Book with QA_RD_DayBook
  await rd.toDashboard(app);
  await app.goto('/report/daybook/db-default');
  await app.waitText('Day Book');
  await app.sleep(3);
  await app.select(PICKER, NAME, { note: `Template ${NAME}` });
  await app.sleep(4);
  await app.screenshot('FE_RD_043');
  expect(await columnHasValues(page, 'Cost'), 'Cost kept on reload').toBe(true);
  expect(await columnHasValues(page, 'MRP'), 'MRP kept on reload').toBe(true);
});
