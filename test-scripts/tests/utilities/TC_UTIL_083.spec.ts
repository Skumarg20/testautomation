// TC_UTIL_083: SMS Notification export header dates (non-Nepali calendar)   (P2; scenario NE-17)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen (ai-projects e2e_specs/notifications-export.md, seen live 12-Oct-2026): /support/sms-notification, h1 "SMS
// Notification", toolbar links a[title="Excel"] / a[title="PDF"] (utilities/TC_UTIL_081), date label
// "<from> -To-<to>"; the Excel file 'SMS Notification.xls' is an HTML table whose heading has "<from> To <to>"; the PDF
// opens in a new tab (Common/GetReportData).
// Menu path Report > Combined Report > 'Management Report' tab > 'SMS Notification' (KB careportal #80743db4): the report
// links of the Combined Report window are clicked by their text (as reports/TC_RPT_032; not walked live, K5).
// Test data: none. The export heading does not depend on SMS rows (an empty log still exports its heading, ai-projects D7).
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", Gregorian calendar).
// Expected kept from the sheet: From = books start, To = books end, as on screen. Known code issue K3 (seen live by
// ai-projects, D2): the heading shows the start date twice ("01-04-2026 To 01-04-2026"): if so this test FAILS on K3.
// Destructive: no (exports only return a file to the browser).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { Response } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App, StepOpts } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ors from '../../lib/outstandingReportSteps';

// ---------------------------------------------------------------- local helpers: exported files (chunk utilities_03, 16-Dec-2026, NOT run)
// PDF: the app opens a report / print PDF in a NEW TAB with a blob URL (code MrgHttpService.service.ts:706-741, KB K8; the
// sale bill Preview as sales/TC_GARM_084, passed). Its bytes are read inside the tab (as the Python runner's
// preview_text step did), or taken from the PDF answer of Common/GetReportData / PrintTemplate export when the tab stays
// blank; the text is read with pdftotext (xpdf, comes with Git for Windows), one string per page.
// Excel: the .xls exports are HTML tables (KB K9; live SMS Notification.xls, GSTR-1): rows are read from the <tr> cells;
// a real workbook (zip) is read with lib/outstandingReportSteps.fileText (openpyxl).
const PDFTOTEXT = ['pdftotext', 'C:\\Program Files\\Git\\ucrt64\\bin\\pdftotext.exe', 'C:\\Program Files\\Git\\mingw64\\bin\\pdftotext.exe'];

/** Text of a PDF file, one string per page (pdftotext -layout, UTF-8; pages end with a form feed). */
function pdfPages(file: string): string[] {
  for (const tool of PDFTOTEXT) {
    try {
      const out = execFileSync(tool, ['-layout', '-enc', 'UTF-8', file, '-'], { encoding: 'utf-8', maxBuffer: 64 << 20 });
      const pages = out.split('\f');
      if (pages.length > 1 && !pages[pages.length - 1].trim()) pages.pop();
      return pages;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    }
  }
  throw new Error('pdftotext is not installed (Git for Windows has it: C:\\Program Files\\Git\\ucrt64\\bin\\pdftotext.exe)');
}

const PDF_ANSWER = /GetReportData|PrintTemplateExport|InvoiceExport/i;

/**
 * Click `sel`: the app opens a PDF in a new tab. The PDF is saved as <outDir>/<name>.pdf and the tab is closed.
 * Returns the file path. Fails when no tab opens or it holds no PDF.
 */
async function pdfFromNewTab(app: App, sel: string, name: string, opts: StepOpts = {}): Promise<string> {
  const page = app.page;
  const caught: Buffer[] = [];
  const onResp = async (r: Response) => {
    if (!PDF_ANSWER.test(r.url())) return;
    const b = await r.body().catch(() => null);
    if (b && b.subarray(0, 5).toString('latin1') === '%PDF-') caught.push(b);
  };
  page.on('response', onResp);
  try {
    const [tab] = await Promise.all([
      page.context().waitForEvent('page', { timeout: 90000 }),
      app.click(sel, { note: `${name}: opens the PDF in a new tab`, ...opts }),
    ]);
    let buf: Buffer | null = null;
    try {
      await tab.waitForLoadState('domcontentloaded', { timeout: 60000 }).catch(() => undefined);
      for (let t = 0; t < 30 && /^about:blank/.test(tab.url()); t++) await tab.waitForTimeout(500);
      const url = tab.url();
      if (!/^about:blank/.test(url)) {
        const b64 = await tab.evaluate(async (u) => {
          const r = await fetch(u);
          const b = new Uint8Array(await r.arrayBuffer());
          let s = '';
          for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
          return btoa(s);
        }, url).catch(() => '');
        if (b64) buf = Buffer.from(b64, 'base64');
      }
      if ((!buf || buf.subarray(0, 5).toString('latin1') !== '%PDF-') && caught.length) buf = caught[caught.length - 1];
      await app.note(`${name}: new tab ${url.slice(0, 80)}, ${buf ? buf.length : 0} bytes`);
    } finally {
      await tab.close().catch(() => undefined);
    }
    expect(buf && buf.subarray(0, 5).toString('latin1'), `${name}: the new tab holds a PDF`).toBe('%PDF-');
    fs.mkdirSync(app.outDir, { recursive: true });
    const file = path.join(app.outDir, `${name}.pdf`);
    fs.writeFileSync(file, buf!);
    return file;
  } finally {
    page.off('response', onResp);
  }
}

const decode = (s: string) => s.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

/** Rows of a downloaded Excel export, each as its cells joined by ' | ' (headings outside the table are rows too). */
function xlsRows(file: string): string[] {
  const raw = fs.readFileSync(file);
  if (raw.subarray(0, 2).toString('latin1') === 'PK') return ors.fileText(file).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const html = raw.toString('utf-8').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
  const rows: string[] = [];
  for (const part of html.split(/<tr[\s>]/i)) {
    const cells = part.split(/<\/t[dh]>|<\/h\d>|<\/p>/i).map((c) => decode(c.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (cells.length) rows.push(cells.join(' | '));
  }
  return rows;
}

const PERIOD = /(\d{2}-\d{2}-\d{4})\s*-?\s*To\s*-?\s*(\d{2}-\d{2}-\d{4})/i;

/** Report (left menu) > 'Combined Report' > 'Management Report' tab > 'SMS Notification'. */
async function openSmsNotification(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report (left menu)' });
  await app.waitText('Combined Report');
  await app.sleep(2);
  await app.clickText('Management Report', { note: "'Management Report' tab" });
  await app.sleep(1.5);
  await app.clickText('SMS Notification', { note: "'SMS Notification'" });
  await app.page.waitForURL(/sms-notification/i, { timeout: 30000 });
  await app.waitText('Show Use Date');
  await app.sleep(3);
}

test('SMS Notification export header dates (non-Nepali calendar)',
  { tag: ['@TC_UTIL_083', '@p2', '@utilities', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_083', createsData: false });
  let screen: string[] = [];
  let excel: string[] = [];
  let pdf: string[] = [];

  await test.step('1. Open Report > Combined Report > Management Report > SMS Notification', async () => {
    await app.useCompany(os.COMPANY);
    await openSmsNotification(app);
  });

  await test.step('2. Note the date label on screen (books start To books end)', async () => {
    const m = ((await app.page.locator('body').innerText()) || '').match(PERIOD);
    expect(m, 'the screen shows its period label "<from> -To-<to>"').toBeTruthy();
    screen = [m![1], m![2]];
    await app.note(`Screen period: ${screen.join(' To ')}`);
    expect(screen[0], 'the screen period is a real range (books start before books end)').not.toBe(screen[1]);
  });

  await test.step('3. Click Excel, open the file and read the period in its heading', async () => {
    await app.download('xpath=//a[@title="Excel"]', 'SMS Notification', { note: 'Excel' });
    const rows = xlsRows(String(app.vars.download ?? ''));
    const line = rows.find((r) => PERIOD.test(r)) || '';
    await app.note(`Excel heading period line: '${line}' (first rows: ${JSON.stringify(rows.slice(0, 5))})`);
    const m = line.match(PERIOD);
    expect(m, 'the Excel heading holds a period "<from> To <to>"').toBeTruthy();
    excel = [m![1], m![2]];
    expect(excel, 'Excel heading: From = books start and To = books end, same as on screen (K3: start date twice)').toEqual(screen);
  });

  await test.step('4. Click PDF and read the period in the PDF heading', async () => {
    const file = await pdfFromNewTab(app, 'xpath=//a[@title="PDF"]', 'TC_UTIL_083_sms_notification');
    const text = pdfPages(file).join('\n');
    const m = text.match(PERIOD);
    await app.note(`PDF period: ${m ? m[0] : '(none)'}`);
    expect(m, 'the PDF heading holds a period "<from> To <to>"').toBeTruthy();
    pdf = [m![1], m![2]];
    expect(pdf, 'PDF heading: From = books start and To = books end, same as on screen (K3: start date twice)').toEqual(screen);
    expect(pdf, 'Excel and PDF headings agree with each other').toEqual(excel);
  });

  await os.home(app);
});
