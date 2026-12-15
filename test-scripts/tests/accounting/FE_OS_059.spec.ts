// FE_OS_059: Agency wise receivable outstanding   (P3, Functional; was TC_CACC_238)
// Expected: outstanding grouped by agency and party; Export and Print work
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Chemist (precondition: sales of items from two companies / agencies already in the company - read only).
// TODO live: the menu path Accounts Report > Outstanding Report > Receivable > Agency Wise (clicked by text), its 'select' step,
// the detail route /report/outstanding-agency-wise-detail/..., and the Print icon (title 'Print' assumed).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Agency wise receivable outstanding → Accounts Report > Outstanding Report > Receivable > Agency Wise → select → detail → rows grouped by agency and party → Excel and PDF export → Print',
  { tag: ['@FE_OS_059', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_059', createsData: false });
  await app.useCompany(rs.CHEMIST);
  await rs.openReport(app, 'receivable');
  await app.clickText('Agency Wise', { exact: false, note: 'Receivable > Agency Wise (TODO live: menu path)' });
  await app.sleep(4);
  await app.press('Enter', { note: 'Select (all agencies) -> detail' });
  await app.sleep(5);
  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_059');
  await app.note(`Agency wise columns: ${JSON.stringify(g.heads)}; ${g.rows.length} rows`);
  expect(g.rows.length, 'rows shown').toBeGreaterThan(0);
  const text = g.rows.map((r) => Object.values(r).join(' ')).join('\n');
  expect(g.heads.some((h) => /agency|company/i.test(h)) || /agency|company/i.test(text), 'grouped by agency').toBe(true);
  expect(g.heads.some((h) => /party|ledger/i.test(h)) || g.rows.some((r) => r['col:LedgerName']), 'and by party').toBe(true);

  const xls = await rs.exportReport(app, 'Excel');
  expect(rs.fileText(xls).length, 'Excel export has content').toBeGreaterThan(0);
  const pdf = await rs.exportReport(app, 'PDF');
  expect(rs.fileText(pdf).length, 'PDF export has content').toBeGreaterThan(0);
  const toasts = os.watchToasts(app);
  await app.click('xpath=(//*[(@title="Print" or @ngbtooltip="Print") and not(ancestor::ngb-modal-window)])[1]', { note: 'Print' });
  await app.sleep(5);
  expect(await toasts(), 'Print gives no error').not.toMatch(/error|bad request|failed/i);
  await rs.home(app);
});
