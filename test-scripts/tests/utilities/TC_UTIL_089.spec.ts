// TC_UTIL_089: PDF of a report whose rows contain non-Latin text (test-created ledger named in Hindi)   (P2; NE-23, MBC-13147)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW ledger 'QA_Exp_UTIL089_<time> खाता' and ONE voucher on it. The ledger is made
// on the proven path (Create/F2 in a sale bill's Select Party, lib/outstandingSteps.createParty: Sundry Debtors) and the
// voucher is a credit sale bill of 1,000.00 (QA_Item_Exempt, 0% GST; lib/outstandingSteps.saleBill, live FE_OS_004),
// in place of the sheet's expense ledger + bank Payment voucher: the case is about the Hindi name in the PDF, and the
// expense-ledger / payment screens are not recorded live. The bill is deleted at the end; the ledger is kept.
// The Hindi word is खाता (no pre-base vowel sign, so its text order in the PDF is the typed order; ai-projects used it too).
// Ledger report: Master > Ledger (Alt+L, 'Ledger Master'), search, double click (reports/TC_RPT_032 helpers); PDF ->
// "Print Configuration" -> Configure -> "Current View" -> Print -> new tab (ai-projects e2e_specs/notifications-export.md).
// What is proven: the PDF text holds the Hindi word as Devanagari letters (pdftotext), with no '?', U+FFFD or box
// characters in its place, and the rest of the PDF (Latin part of the name, the bill number) reads normally.
// QUESTION: "no black dots" is how the letters LOOK (a font without Devanagari glyphs can still carry the right text);
// the PDF file is kept in the test output for a look, the script cannot judge the glyph shapes.
// Data notes: company QA GST Billing General (os.COMPANY) instead of QA Garment (no 0% item there, TC_ACC_072).
// Destructive: creates a ledger and a sale bill (bill deleted at the end), only in the QA company.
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

const HINDI = 'खाता';
const ICON = (title: string) => `xpath=(//*[(@title="${title}" or @ngbtooltip="${title}") and not(ancestor::ngb-modal-window)])[1]`;
const CONFIGURE = 'xpath=(//ngb-modal-window)[last()]//*[self::label or self::span or self::input or self::div][normalize-space()="Configure"]';
const PRINT_BTN = 'xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Print"]';

/** Master > Ledger (Alt+L) -> search -> double click the name: the report 'Ledger : <name>' is open. */
async function openLedgerReport(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."] >> visible=true', name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${name}"])[1]`, { note: `Ledger report of ${name}` });
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
  await app.sleep(4);
}

test('PDF of a report whose rows contain non-Latin text (test-created ledger named in Hindi)',
  { tag: ['@TC_UTIL_089', '@p2', '@utilities', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_089', createsData: true });
  const latin = os.freshName('QA_Exp_UTIL089');
  const ledger = `${latin} ${HINDI}`;
  let bill = '';
  let text = '';

  try {
    await test.step('1. Log in and open QA Garment', async () => {
      await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    });

    await test.step('2-3. Open Master > Ledger, create the Hindi-named expense ledger, F10 Save; post one Payment voucher on it from the bank ledger', async () => {
      bill = await os.saleBill(app, ledger, 1000, { create: true });   // the ledger is created in the bill's Select Party
      expect(bill, 'the voucher on the Hindi-named ledger is saved').toBeTruthy();
    });

    await test.step('4. Open the Ledger report of that ledger', async () => {
      await openLedgerReport(app, ledger);
      await app.assertText(HINDI, { note: 'the report shows the Hindi name' });
    });

    await test.step('5. Click PDF; in Print Configuration tick Configure, keep "Current View", click Print', async () => {
      await app.click(ICON('PDF'), { note: 'PDF' });
      await app.waitText('Print Configuration');
      await app.sleep(1);
      await app.click(CONFIGURE, { insideModal: true, note: 'Tick Configure' });
      await app.sleep(1.5);
      await app.assertText('Current View', { note: '"Current View" kept' });
      const file = await pdfFromNewTab(app, PRINT_BTN, 'TC_UTIL_089_ledger_hindi', { insideModal: true });
      text = pdfPages(file).join('\n');
      await app.note(`PDF text (start): ${text.replace(/\s+/g, ' ').slice(0, 400)}`);
    });

    await test.step('6. Read the ledger name in the PDF', async () => {
      const flat = text.replace(/\s+/g, ' ');
      expect(flat, 'the Hindi word prints as Devanagari text').toContain(HINDI);
      expect(flat, 'the ledger name prints in full (Latin part + Hindi word)').toContain(`${latin} ${HINDI}`);
      const after = flat.slice(flat.indexOf(latin) + latin.length, flat.indexOf(latin) + latin.length + 12);
      expect(after, 'no question marks, U+FFFD or boxes in place of the letters').not.toMatch(/[?�■□●•]/);
      expect(flat, 'the rest of the PDF is normal: the voucher (bill number) is listed').toContain(bill);
    });
  } finally {
    await app.cleanup(async () => {
      if (!bill) return;
      await os.home(app);
      const said = await os.deleteBill(app, bill);
      await app.note(`Clean-up: delete bill ${bill}: ${said}`);
    });
  }
  await os.home(app);
});
