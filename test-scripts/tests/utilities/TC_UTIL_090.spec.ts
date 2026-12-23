// TC_UTIL_090: Multi-page PDF (ledger register over 1 page)   (P2; scenario NE-24, MB-031813)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Report: Trial Balance, route /report/trialbalance/tb-group with its '+ Expand All' button (lib/outstandingReportSteps
// trialBalanceGroup; e2e_specs/accounting-reports.md). PDF -> "Print Configuration" -> Configure -> "Current View" ->
// Print -> new tab (ai-projects e2e_specs/notifications-export.md). The PDF text is read page by page with pdftotext.
// Test data: none (the QA company's own ledgers; every test run adds parties, so the expanded Trial Balance is long).
// Expected: page 2 repeats the company name and the report title. When the PDF has only one page the case cannot be
// judged (sheet): the test then FAILS with that message instead of passing.
// QUESTION: "same margins as page 1; no text cut at the edge" is a look at the page; pdftotext gives no positions, so only
// the header is asserted. The PDF is kept in the test output for that look.
// Data notes: company QA GST Billing General (os.COMPANY; "any company with enough ledgers").
// Destructive: no.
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

const ICON = (title: string) => `xpath=(//*[(@title="${title}" or @ngbtooltip="${title}") and not(ancestor::ngb-modal-window)])[1]`;
const CONFIGURE = 'xpath=(//ngb-modal-window)[last()]//*[self::label or self::span or self::input or self::div][normalize-space()="Configure"]';
const PRINT_BTN = 'xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Print"]';

test('Multi-page PDF (ledger register over 1 page)',
  { tag: ['@TC_UTIL_090', '@p2', '@utilities', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_090', createsData: false });
  let pages: string[] = [];

  await test.step('1. Log in and open QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // any company with enough ledgers: QA GST Billing General
    await os.home(app);
  });

  await test.step('2. Open Report > Trial Balance (or a long ledger register)', async () => {
    await app.goto('/report/trialbalance/tb-group', { note: 'Report > Trial Balance' });
    await app.waitText('Trial Balance');
    await app.sleep(4);
  });

  await test.step('3. Expand all groups so the report is long', async () => {
    await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { note: '+ Expand All' });
    await app.sleep(4);
  });

  await test.step('4. Click PDF; in Print Configuration tick Configure, keep "Current View", click Print', async () => {
    await app.click(ICON('PDF'), { note: 'PDF' });
    await app.waitText('Print Configuration');
    await app.sleep(1);
    await app.click(CONFIGURE, { insideModal: true, note: 'Tick Configure' });
    await app.sleep(1.5);
    await app.assertText('Current View', { note: '"Current View" kept' });
    const file = await pdfFromNewTab(app, PRINT_BTN, 'TC_UTIL_090_trial_balance', { insideModal: true });
    pages = pdfPages(file);
    await app.note(`PDF pages: ${pages.length}`);
  });

  await test.step('5. In the PDF tab go to page 2', async () => {
    expect(pages.length, 'the PDF has a page 2 (if it fits on one page the case cannot be judged: pick a longer report)').toBeGreaterThanOrEqual(2);
  });

  await test.step('6. Read the top of page 2 and check its margins', async () => {
    const top = pages[1].split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 8).join(' | ');
    await app.note(`Top of page 2: ${top}`);
    expect(top, 'page 2 repeats the company name').toContain(os.COMPANY);
    expect(top, 'page 2 repeats the report title "Trial Balance"').toMatch(/Trial Balance/i);
  });

  await os.home(app);
});
