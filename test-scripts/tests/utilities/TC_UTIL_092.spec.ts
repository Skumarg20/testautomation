// TC_UTIL_092: Sale bill (test-created) > Print window > Preview, then Close   (P2; scenario NE-26)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill customer QA_Cust_UTIL092_<time> (Create/F2 in the bill's Select
// Party, lib/outstandingSteps.createParty) and one credit sale bill of 100.00 with the 0% item QA_Item_Exempt.
// Data notes: company QA GST Billing General (os.COMPANY) instead of QA Garment (no 0% item there, TC_ACC_072). The sheet's
// "Qty 1, Rate 100" cannot be typed: QA_Item_Exempt sells at 50 and a rate above its M.R.P. is refused (live FE_OS_004),
// so 100.00 = 2 x 50 (lib/outstandingSteps.itemLine), still 0% GST, total = line amount.
// Print window after the save: 'Select Format' with select#format, the Preview button (id starts with "preview") opens the
// PDF in a new tab, Close closes the window (sales/TC_GARM_084, passed 20-Nov-2026). The preview PDF is read with pdftotext.
// Destructive: creates a customer and a sale bill; the bill is deleted at the end (Sale > Bill list, three dots, Delete).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { Response } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App, StepOpts } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ors from '../../lib/outstandingReportSteps';
import { dmy, today } from '../../lib/render';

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

const LAST = 'xpath=(//ngb-modal-window)[last()]';
const windowsText = async (app: App) => ((await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])) || []).join('\n');

test('Sale bill (test-created) > Print window > Preview, then Close',
  { tag: ['@TC_UTIL_092', '@p2', '@utilities', '@print'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_092', createsData: true });
  const party = os.freshName('QA_Cust_UTIL092');
  let bill = '';
  let saved = false;
  let text = '';

  try {
    await test.step('1. Log in and open QA Garment', async () => {
      await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    });

    await test.step('2. Open Sale > Bill', async () => {
      await os.newSaleBill(app);
    });

    await test.step('3. Pick the test customer as Party', async () => {
      await os.createParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('4. Add one line: the 0% GST item, Qty 1, Rate 100', async () => {
      await os.itemLine(app, 100);   // 2 x 50 = 100.00, checks the Invoice Value 100.00
      bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
      expect(bill, 'the bill has a number').toBeTruthy();
    });

    await test.step('5. Press F10 / End to save as a credit bill', async () => {
      for (let i = 0; i < 3 && !app.failed; i++) {
        if (await app.page.locator('ngb-modal-window:visible').count()) break;
        await app.press('F10', { note: 'F10 Save' });
        await app.sleep(2.5);
      }
      if (/Mode Of Payment/i.test(await windowsText(app))) {
        await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE with nothing received (credit bill)' });
      }
      saved = true;   // from here the bill may exist: the clean-up looks for it
      await app.waitText('Select Format', { note: 'the bill is saved: the Print window opens' });
    });

    await test.step('6. In the "Print" window that opens keep the default format under Select Format', async () => {
      const fmt = await app.page.locator(`${LAST}//select[@id="format"]`).first().evaluate((e) => {
        const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
      });
      await app.note(`Default format: '${fmt}'`);
      expect(fmt, 'a default format is selected').toBeTruthy();
    });

    await test.step('7. Click Preview', async () => {
      const file = await pdfFromNewTab(app, `${LAST}//button[starts-with(@id,"preview")]`, 'TC_UTIL_092_preview', { insideModal: true });
      text = pdfPages(file).join('\n').replace(/\s+/g, ' ');
    });

    await test.step('8. Read bill no., date and total in the preview PDF', async () => {
      await app.note(`Preview text: ${text.slice(0, 600)}`);
      expect(text, 'preview shows the same bill number as the saved bill').toContain(bill);
      expect(text, 'date prints as dd-mm-yyyy, the same as on screen (today)').toContain(dmy(today()));
      expect(text, 'total equals the bill amount (100.00, no tax)').toMatch(/(^|[^\d.,])100\.00([^\d]|$)/);
    });

    await test.step('9. Click Close on the Print window', async () => {
      await app.click('role=button:Close', { insideModal: true, note: 'Close the Print window' });
      await app.sleep(2);
      await os.home(app);
    });

    await test.step('10. Open the sale bill list and find the bill', async () => {
      await os.saleBillList(app);
      expect(await os.inList(app, bill), 'after Close the bill is still saved and listed').toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      if (!saved || !bill) return;
      await os.home(app);
      const said = await os.deleteBill(app, bill);
      await app.note(`Clean-up: delete bill ${bill}: ${said}`);
    });
  }
  await os.home(app);
});
