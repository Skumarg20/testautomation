// TC_UTIL_109: Export from company B after viewing company A   (P2; scenario NE-43)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/notifications-export.md (live 2026-10-12): /support/sms-notification, toolbar link titled
//   "Excel" (TC_UTIL_081), data RegisterUser/GetSmsHistoryByuserID; Excel = "SMS Notification.xls", an HTML table: h1 company,
//   h2 address, h3 "SMS Notification", p "<from> To <to>", columns Date, SendTo, NotificationType, Content, Unit.
// Companies: A = QA Garment, B = QA Chemist (sheet); switched with app.useCompany. The report is opened by its route.
// Step 8 (the PDF icon) is optional in the sheet and opens a new browser tab: not done.
// Known defect K3 / D2: the heading period shows the books start twice - not checked (sheet: do not fail for it).
// With an empty grid the sheet allows the warning "Exporting data not found !" instead of a file (D7: live it still saved a file).
// Not destructive (the export only returns a file to the browser). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as qa from '../../lib/qaCompany';
import * as os from '../../lib/outstandingSteps';

const A = 'QA Garment';
const B = 'QA Chemist';

/** SMS Notification by its route; the number of log rows the server returned for the grid. */
async function smsReport(app: App): Promise<number> {
  const res = app.page.waitForResponse((r) => /GetSmsHistoryByuserID/i.test(r.url()), { timeout: 60000 });
  await app.goto('/support/sms-notification');
  await app.waitText('SMS Notification');
  let n = 0;
  try {
    const d = (JSON.parse(await (await res).text()) as { Data?: unknown }).Data;
    n = Array.isArray(d) ? d.length : 0;
  } catch { n = 0; }
  await app.sleep(3);
  return n;
}
const strip = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

test('Export from company B after viewing company A',
  { tag: ['@TC_UTIL_109', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_109', createsData: false });
  const page = app.page;
  let rowsB = -1;
  let gridRowsB = -1;
  let file = '';
  let warning = '';
  let html = '';

  await test.step('1. Log in and open company A (QA Garment)', async () => {
    await app.useCompany(A);
    expect(await qa.current(page), 'company A is open').toBe(A);
  });
  await test.step('2. Open Reports > Combined Report > Management Report > SMS Notification and look at the grid (do not export yet)', async () => {
    const n = await smsReport(app);
    await app.note(`A: ${n} SMS log row(s)`);
  });
  await test.step('3. Click the profile picture > "Switch" and double-click company B (QA Chemist); wait for company B\'s Dashboard', async () => {
    await app.useCompany(B);
    expect(await qa.current(page), 'company B is open').toBe(B);
  });
  await test.step('4. Open Reports > Combined Report > Management Report > SMS Notification in company B; count the grid rows', async () => {
    rowsB = await smsReport(app);
    gridRowsB = await page.locator('[role="row"][row-index]:not(.ag-header-row), table tbody tr').count();
    await app.note(`B: ${rowsB} log row(s) from the server, ${gridRowsB} grid row(s) drawn`);
  });
  await test.step('5. Click the Excel icon (title "Excel") in the report toolbar', async () => {
    const toasts = os.watchToasts(app);
    const dl = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
    await app.click('xpath=//a[@title="Excel"]', { note: 'Excel' });
    const d = await dl;
    warning = await toasts();
    if (d) {
      const dir = path.join(app.outDir, 'downloads');
      fs.mkdirSync(dir, { recursive: true });
      file = path.join(dir, `${Date.now()}_${d.suggestedFilename()}`);
      await d.saveAs(file);
      expect(d.suggestedFilename(), 'the file is "SMS Notification.xls"').toBe('SMS Notification.xls');
    } else {
      expect(rowsB, 'no file only when the grid is empty').toBe(0);
      expect(warning, 'with an empty grid: warning "Exporting data not found !"').toMatch(/Exporting data not found/i);
    }
  });
  await test.step('6. Open the downloaded file "SMS Notification.xls" (it is an HTML table; open it in Excel or a browser)', async () => {
    if (!file) return;     // empty grid and the warning instead of a file (asserted in step 5)
    html = fs.readFileSync(file, 'utf-8');
    expect(html, 'the file is an HTML table').toMatch(/<table/i);
  });
  await test.step('7. Read the heading lines at the top (company name, report title, period) and the rows below', async () => {
    if (!file) return;
    const h1 = strip((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ?? ['', ''])[1]);
    const heading = strip(html.split(/<table/i)[0]);
    await app.note(`export heading: ${heading.slice(0, 300)}`);
    expect(h1, 'the export heading CompanyName is company B').toContain(B);
    expect(heading, 'never company A').not.toContain(A);
    expect(heading, 'the heading shows the title "SMS Notification"').toContain('SMS Notification');
    const trs = html.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
    const head = strip(trs.find((r) => /NotificationType/i.test(r)) ?? '');
    for (const c of ['Date', 'SendTo', 'NotificationType', 'Content', 'Unit']) expect(head, `column ${c}`).toContain(c);
    const data = trs.filter((r) => /<td/i.test(r) && !/NotificationType/i.test(r));
    expect(data.length, "the number of data rows in the file = the number of rows in company B's grid").toBe(rowsB);
  });
  await app.useCompany(A);
});
