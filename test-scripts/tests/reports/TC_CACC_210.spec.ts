// TC_CACC_210: Report export file names include the report name and period   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW debtor QA_Party_CACC_210_<time> with a credit sale bill of 1,000 today
// (QA_Item_Exempt, os.saleBill), so the Outstanding, Day Book and Trial Balance of today are not empty.
// Data notes: company QA GST Billing General (os.COMPANY). GSTR-1 for 01-09-2026..30-09-2026 is a closed month of the QA
// company (the sheet's own period); its data are not made here. Selectors: GSTR-1 from gst/TC_CACC_060 (Report >
// Statutory Report > GSTR-1), Date Filter #fromDateFilter / #toDateFilter / #btn-Ok and export links a[title="Excel"],
// a[title="PDF"] (backend/knowledge/e2e_specs/gst-report-export.md, live 2026), Trial Balance /report/trialbalance/tb-group,
// Day Book /report/daybook/db-default, Outstanding Receivable Alt+O.
// QUESTION: the date format inside the Trial Balance file name is not known; dd-mm-yyyy (as GSTR-1) is asserted.
// QUESTION: the sheet marks Outstanding / Day Book file names as undocumented: only the generic-name rule is asserted for them.
// Destructive: creates a party and a sale bill in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const EXCEL = 'xpath=(//a[@title="Excel"] | //*[@title="Excel" or @title="Export Excel" or @ngbtooltip="Excel"])[not(ancestor::ngb-modal-window)][1]';
const PDF = 'xpath=(//a[@title="PDF"] | //*[@title="PDF" or @title="Pdf" or @title="Export PDF" or @ngbtooltip="PDF"])[not(ancestor::ngb-modal-window)][1]';

/** Click an export link; returns the suggested file name of the download (app.download saves it as <ts>_<name>). */
async function exportName(app: App, sel: string, what: string): Promise<string> {
  await app.download(sel, { note: `${what} export`, timeoutMs: 90000 });
  const name = path.basename(String(app.vars.download ?? '')).replace(/^\d+_/, '');
  await app.note(`${what}: file name '${name}'`);
  return name;
}

/** Alt+D Date Filter: From / To, Ok. */
async function period(app: App, from: string, to: string): Promise<void> {
  await app.press('Alt+d', { note: 'Alt+D Date Filter' });
  await app.waitText('Date Filter');
  await app.press('Control+a', { target: 'input#fromDateFilter' });
  await app.fill('input#fromDateFilter', from, { insideModal: true, fixedDate: true, note: `From ${from}` });
  await app.press('Control+a', { target: 'input#toDateFilter' });
  await app.fill('input#toDateFilter', to, { insideModal: true, fixedDate: true, note: `To ${to}` });
  await app.click('#btn-Ok', { insideModal: true, note: 'Ok' });
  await app.sleep(4);
}

/** "No file has a generic name such as 'download', 'report' or only a GUID." */
function notGeneric(name: string, what: string): void {
  const stem = name.replace(/\.[A-Za-z0-9]+$/, '').trim();
  expect(stem, `${what}: the file has a name`).not.toBe('');
  expect(stem, `${what}: not a generic name 'download' / 'report'`).not.toMatch(/^(download|report|export|file)(\s*\(\d+\))?$/i);
  expect(stem, `${what}: not only a GUID`).not.toMatch(/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i);
}

test('Report export file names include the report name and period',
  { tag: ['@TC_CACC_210', '@p3', '@reports', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_210', createsData: true });
  const party = os.freshName('QA_Party_CACC_210');
  const from = rs.fyStart();
  const to = os.todayDash();
  const names: Record<string, string> = {};

  await test.step('Precondition: some data in the period so the reports are not empty', async () => {
    await app.useCompany(os.COMPANY);
    await os.saleBill(app, party, 1000, { create: true });
  });

  await test.step('1. Open Report > Statutory Report > GSTR-1 for 01-09-2026 to 30-09-2026 and click the Excel / export icon.', async () => {
    await os.home(app);
    await app.openScreen('report');
    await app.clickText('Statutory Report');
    await app.clickText('GSTR-1');
    await app.waitText('B2C(Small)');
    await app.sleep(2);
    await period(app, '01-09-2026', '30-09-2026');
    names.gstr1 = await exportName(app, EXCEL, 'GSTR-1 Excel');
  });

  await test.step('2. Look at the downloaded file name.', async () => {
    expect(names.gstr1, "GSTR-1 export is named like 'GSTR-1 01-09-2026 to 30-09-2026.xls'").toMatch(/^GSTR-1 01-09-2026 to 30-09-2026\.xlsx?$/i);
  });

  await test.step('3. Open Report > Combined Report > Accounts Report tab > Trial Balance for a period; click the Excel icon, then the PDF icon.', async () => {
    await os.home(app);
    await app.goto('/report/trialbalance/tb-group');
    await app.waitText('Trial Balance');
    await app.sleep(4);
    await period(app, from, to);
    names.tbXls = await exportName(app, EXCEL, 'Trial Balance Excel');
    names.tbPdf = await exportName(app, PDF, 'Trial Balance PDF');
  });

  await test.step('4. Look at both file names.', async () => {
    for (const k of ['tbXls', 'tbPdf']) {
      expect(names[k], "Trial Balance export file name contains 'Trial Balance'").toMatch(/Trial\s*Balance/i);
      expect(names[k], `period report: the file name carries the From date ${from}`).toContain(from);
      expect(names[k], `period report: the file name carries the To date ${to}`).toContain(to);
    }
  });

  await test.step('5. Open the Outstanding Report > Receivable > Ledger Wise and click Excel and PDF; look at the file names.', async () => {
    await rs.openReport(app, 'receivable');
    names.osXls = await exportName(app, EXCEL, 'Outstanding Excel');
    names.osPdf = await exportName(app, PDF, 'Outstanding PDF');
  });

  await test.step('6. Open Day Book for a date and export to Excel; look at the file name.', async () => {
    await os.home(app);
    await app.goto('/report/daybook/db-default');
    await app.waitText('Day Book');
    await app.sleep(4);
    names.dbXls = await exportName(app, EXCEL, 'Day Book Excel');
  });

  await test.step("Expected: no file has a generic name such as 'download', 'report' or only a GUID", async () => {
    await app.note(`File names: ${JSON.stringify(names)}`);
    for (const [k, n] of Object.entries(names)) notGeneric(n, k);
  });

  await os.home(app);
});
