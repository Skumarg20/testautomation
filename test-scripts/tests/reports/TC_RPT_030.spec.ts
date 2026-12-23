// TC_RPT_030: Export as CSV and Word   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario LR-19. Test data the script makes itself (the sheet's "QA_Party_Debtor has entries"): a NEW party
// QA_LR_RPT_030_<time> with one credit sale bill of 100.00 today (QA_Item_Exempt x 50); the bill is deleted at the end.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General).
// TODO live: the Export icon of the Ledger Master list and its 'Export' window (KB careportal 296613#2: Excel, PDF, Word,
// CSV; click Save) are not recorded. The CSV is read as text, the Word file (.docx) through its document.xml.
// Destructive: creates a party and a sale bill; the bill is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ors from '../../lib/outstandingReportSteps';
import { dmy, parseDay, today } from '../../lib/render';
import * as fs from 'node:fs';
import { execFileSync } from 'node:child_process';

// ---------------------------------------------------------------- local helpers (no lib helper covers these report screens)
const MODAL = 'ngb-modal-window';
/** Stop the spec's own page reads once an app step has failed (the runner keeps the first failure). */
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
/** '1,500.000 Cr' -> -1500, '1,500.000 Dr' -> 1500, '' -> 0 */
const signed = (s: string) => os.num(s) * (/cr/i.test(s) ? -1 : 1);
const cents = (n: number) => Math.round(n * 100) / 100;
/** 31-03 of the current financial year (dd-mm-yyyy). */
const fyEnd = () => `31-03-${Number(ors.fyStart().slice(-4)) + 1}`;
/** Is the cell's date the day `d`? ('16-12-2026', '16/12/2026', '2026-12-16', '16-Dec-2026') */
const sameDay = (cell: string, d: Date) => { const p = parseDay(cell.trim().replace(/\//g, '-')); return !!p && dmy(p) === dmy(d); };
/** A date typed / shown as dd-mm-yyyy, in any separator, as a regex source. */
const dateRe = (ddmmyyyy: string) => ddmmyyyy.split('-').join('[-/.]');

type Row = Record<string, string>;
/**
 * Every row of the page's report grids (not of a window), each grid scrolled top to bottom so no row is missed. The pinned
 * name column and the amount columns of one row (same grid, same row-index) are merged; pinned (total) rows are kept
 * apart and come last. Keys are the col-ids; '__text' = all cells joined.
 */
async function gridRows(app: App): Promise<Row[]> {
  halt(app);
  const raw = (await app.page.evaluate(async () => {
    const out: Record<string, Record<string, string>> = {};
    const order: Record<string, number> = {};
    const roots = [...document.querySelectorAll('.ag-root')].filter((r) => !r.closest('ngb-modal-window'));
    const grab = () => roots.forEach((root, gi) => root.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const pin = r.closest('.ag-floating-bottom, .ag-floating-top') ? 1 : 0;
      const idx = Number(r.getAttribute('row-index'));
      const k = `${gi}:${pin}:${idx}`;
      out[k] = out[k] || {};
      order[k] = gi * 1e7 + pin * 1e6 + idx;
      r.querySelectorAll('[col-id]').forEach((c) => {
        const t = ((c as HTMLElement).innerText || '').trim();
        if (t) out[k][c.getAttribute('col-id')!] = t;
      });
    }));
    grab();
    for (const root of roots) {
      const v = root.querySelector('.ag-body-viewport') as HTMLElement | null;
      if (!v) continue;
      for (let y = 0; y <= v.scrollHeight; y += 250) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
      v.scrollTop = 0;
    }
    return Object.keys(out).filter((k) => Object.keys(out[k]).length).sort((a, b) => order[a] - order[b]).map((k) => out[k]);
  })) as Row[];
  return raw.map((r) => ({ ...r, __text: Object.values(r).join(' | ') }));
}

/** Header texts of the page's grids (not of a window). */
async function headers(app: App): Promise<string[]> {
  halt(app);
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')].filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

/** The row one of whose cells is exactly `name`. */
const byName = (rows: Row[], name: string) => rows.find((r) => Object.entries(r).some(([k, v]) => k !== '__text' && v.trim() === name));

/** The whole text of the page (report heading, date range). */
const pageText = async (app: App) => ((await app.page.locator('body').innerText().catch(() => '')) || '').replace(/\s+/g, ' ');

test("Export as CSV and Word",
  { tag: ['@TC_RPT_030', '@p2', '@reports', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_030', createsData: true });
  const party = os.freshName('QA_LR_RPT_030');
  const WIN = '(//ngb-modal-window)[last()]';
  let bill = '';
  /** Text of a downloaded file: a .docx through word/document.xml, anything else as text. */
  const fileTextAny = (file: string): string => {
    if (!file || !fs.existsSync(file)) return '';
    if (/\.docx$/i.test(file)) {
      try {
        return execFileSync('python', ['-I', '-c', 'import sys,zipfile,re\nz=zipfile.ZipFile(sys.argv[1])\nprint(re.sub(r"<[^>]+>"," ",z.read("word/document.xml").decode("utf-8","ignore")))', file], { encoding: 'utf-8' });
      } catch (e) { return `(could not read ${file}: ${String(e).slice(0, 120)})`; }
    }
    return fs.readFileSync(file).toString('latin1');
  };
  const exportAs = async (format: string): Promise<string> => {
    await app.click(`xpath=(${WIN}//*[self::label or self::span or self::button or self::li or self::a][normalize-space()="${format}"])[last()]`, { insideModal: true, note: format });
    await app.sleep(1);
    await app.download(`xpath=(${WIN}//button[normalize-space()="Save"])[1]`, { note: 'Save', timeoutMs: 90000 });
    halt(app);
    const file = String(app.vars.download ?? '');
    await app.note(`${format}: ${file}`);
    return file;
  };
  try {
    await test.step("1. Log in and open company QA Billing General", async () => {
      await app.useCompany(os.COMPANY);
      bill = await os.saleBill(app, party, 100, { create: true });
      expect(bill, 'precondition: the party has an entry').toBeTruthy();
    });

    await test.step("2. Open Master > Accounts Master > Ledger", async () => {
      await os.home(app);
      await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
      await app.waitText('Ledger Master');
      await app.sleep(3);
    });

    await test.step("3. Highlight QA_Party_Debtor and click the Export icon; the \"Export\" window opens", async () => {
      await app.fill('input[placeholder="Search here.."] >> visible=true', party, { note: `Search ${party}` });
      await app.sleep(3);
      await app.click(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${party}"])[1]`, { note: `Highlight ${party}` });
      await app.click('xpath=(//*[(@title="Export" or @ngbtooltip="Export" or @mattooltip="Export" or normalize-space()="Export") and not(ancestor::ngb-modal-window)])[1]', { note: 'Export icon' });
      await app.waitText('Export');
      await app.sleep(2);
    });

    await test.step("4. Look at the formats offered", async () => {
      halt(app);
      const w = await app.page.locator(`${MODAL}:visible`).last().innerText().catch(() => '');
      for (const f of ['Excel', 'PDF', 'Word', 'CSV']) expect(w, `the Export window offers ${f}`).toMatch(new RegExp(`\\b${f}\\b`, 'i'));
    });

    await test.step("5. Choose CSV and click Save; then repeat with Word", async () => {
      const csv = await exportAs('CSV');
      expect(csv, 'a CSV file downloads').toMatch(/\.csv$/i);
      expect(fileTextAny(csv), `the CSV is for ${party}`).toContain(party);
      await app.click('xpath=(//*[(@title="Export" or @ngbtooltip="Export" or @mattooltip="Export" or normalize-space()="Export") and not(ancestor::ngb-modal-window)])[1]',
        { unlessText: 'Word', note: 'Export icon again (when the window closed after Save)' });
      await app.sleep(2);
      const word = await exportAs('Word');
      expect(word, 'a Word file downloads').toMatch(/\.docx?$/i);
      expect(fileTextAny(word), `the Word file is for ${party}`).toContain(party);
    });
  } finally {
    await app.cleanup(async () => {
      if (bill) await os.deleteBill(app, bill);
    });
  }
  await os.home(app);
});
