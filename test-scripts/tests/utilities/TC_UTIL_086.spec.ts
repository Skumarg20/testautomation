// TC_UTIL_086: Receivable outstanding export does not contain ledgers outside the report   (P2; scenario NE-20, MB-037757)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill customer QA_Cust_UTIL086_<time> (Sundry Debtors, made from the
// sale bill's Select Party, lib/outstandingSteps.createParty) and one unpaid credit sale bill of 1,000.00 for it
// (QA_Item_Exempt, 0% GST, 20 x 50: lib/outstandingSteps.saleBill, live FE_OS_004). The bill is deleted at the end; the
// customer ledger is kept (no ledger delete path is recorded).
// Data notes: company QA GST Billing General (os.COMPANY) instead of QA Garment: QA Garment has no 0% item (TC_ACC_072).
// The bill-wise view is opened as lib/outstandingReportSteps.billWise does (Alt+O list, the party, Enter: seen live,
// FE_OS series); the sheet's page object uses F8 from the party.
// Export (ai-projects e2e_specs/notifications-export.md, ledger report, seen live): Excel / PDF open "Print Configuration"
// with a "Configure" check box; ticked, it shows the view list ("Current View" selected) and the button "Print".
// TODO live: that the outstanding report uses the same Print Configuration ("to verify live" in the ai-projects spec).
// "Row" of a file = a table row (Excel) / a text line (PDF) holding one of the bill numbers shown on screen.
// Destructive: creates a customer and a sale bill (deleted at the end), only in the QA company.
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
const NOT_RECEIVABLE = /^(Cash|CGST|SGST|IGST)\b/i;

/** Excel / PDF icon -> "Print Configuration" -> tick Configure -> "Current View" kept. */
async function printConfiguration(app: App, icon: 'Excel' | 'PDF'): Promise<void> {
  await app.click(ICON(icon), { note: icon });
  await app.waitText('Print Configuration');
  await app.sleep(1);
  await app.click(CONFIGURE, { insideModal: true, note: 'Tick Configure' });
  await app.sleep(1.5);
  await app.assertText('Current View', { note: '"Current View" is offered (kept as selected)' });
}

const word = (no: string) => new RegExp(`(^|[^\\w])${no.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\w]|$)`);

test('Receivable outstanding export does not contain ledgers outside the report',
  { tag: ['@TC_UTIL_086', '@p2', '@utilities', '@export', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_086', createsData: true });
  const party = os.freshName('QA_Cust_UTIL086');
  let bill = '';
  let screenBills: string[] = [];

  try {
    await test.step('1. Log in and open QA Garment', async () => {
      await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    });

    await test.step('2. Create the test customer and one unpaid credit sale bill for it', async () => {
      bill = await os.saleBill(app, party, 1000, { create: true });
      expect(bill, 'the sale bill is saved (Bill No.)').toBeTruthy();
    });

    await test.step('3. Open the receivable outstanding of that customer (select the party and press F8 for the bill-wise view)', async () => {
      await ors.billWise(app, party);
    });

    await test.step('4. Note the bill rows shown', async () => {
      const rows = ors.billRows(await ors.readGrid(app));
      screenBills = rows.map((r) => r.BillNo);
      await app.note(`Bill rows on screen: ${JSON.stringify(screenBills)}`);
      expect(screenBills, 'the test bill is shown on screen').toContain(bill);
    });

    await test.step('5. Click Excel; in Print Configuration tick Configure, keep "Current View", click Print', async () => {
      await printConfiguration(app, 'Excel');
      await app.download(PRINT_BTN, { insideModal: true, note: 'Print (Excel file)', timeoutMs: 90000 });
    });

    await test.step('6. Open the file and read the ledger / party names in every row', async () => {
      const rows = xlsRows(String(app.vars.download ?? ''));
      await app.note(`Excel rows: ${JSON.stringify(rows.slice(0, 40))}`);
      expect(rows.some((r) => word(bill).test(r)), 'the file holds the test bill shown on screen').toBe(true);
      const cells = rows.flatMap((r) => r.split(' | ').map((c) => c.trim()));
      expect(cells.filter((c) => NOT_RECEIVABLE.test(c)), 'no row named Cash, CGST, SGST or IGST in the Excel file').toEqual([]);
      const billRows = rows.filter((r) => screenBills.some((b) => word(b).test(r)));
      expect(billRows.length, 'Excel row count matches the screen').toBe(screenBills.length);
    });

    await test.step('7. Repeat with PDF and read the PDF', async () => {
      await printConfiguration(app, 'PDF');
      const file = await pdfFromNewTab(app, PRINT_BTN, 'TC_UTIL_086_receivable', { insideModal: true });
      const lines = pdfPages(file).join('\n').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      await app.note(`PDF lines: ${JSON.stringify(lines.slice(0, 40))}`);
      expect(lines.some((l) => word(bill).test(l)), 'the PDF holds the test bill shown on screen').toBe(true);
      const cells = lines.flatMap((l) => l.split(/\s{2,}/));
      expect(cells.filter((c) => NOT_RECEIVABLE.test(c)), 'no row named Cash, CGST, SGST or IGST in the PDF').toEqual([]);
      const billLines = lines.filter((l) => screenBills.some((b) => word(b).test(l)));
      expect(billLines.length, 'PDF row count matches the screen').toBe(screenBills.length);
    });
  } finally {
    // clean-up runs also after a failed step (app.cleanup); only the bill this test saved is deleted
    await app.cleanup(async () => {
      if (!bill) return;
      await os.home(app);
      const said = await os.deleteBill(app, bill);
      await app.note(`Clean-up: delete bill ${bill}: ${said}`);
    });
  }
  await os.home(app);
});
