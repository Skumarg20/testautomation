// TC_CMAS_032: Ledger list pages 20 rows and Excel/PDF export contains all rows   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY); it has well over 20
// ledgers (every Outstanding run adds parties).
// How rows are counted: ag-Grid draws only the rows on screen, so the rows LOADED are counted from the list's own server
// answers (the Ledger list request, KB ledger-flow.md#i: page size 20 for the list, 9999 for PDF / Excel): the ledger
// names of every answer are collected while the list is scrolled to the end. The Excel / PDF files are read with
// outstandingReportSteps.fileText (Python openpyxl / pypdf).
// NOT seen live: the list's request URL (any response whose URL names 'ledger' and holds a list of rows with a ledger
// name), and the Export > Excel / PDF controls (an 'Export' button with the entries 'Excel' / 'PDF', or icons titled so).
// Test data: none (read only).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Response } from '@playwright/test';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const PAGE = 20;

test('Ledger list pages 20 rows and Excel/PDF export contains all rows → Ledger list loads 20 rows → scrolling loads page 2 → Excel and PDF contain every ledger, not only the visible page',
  { tag: ['@TC_CMAS_032', '@p2', '@masters', '@ledger', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_032', createsData: false });
  const pages: string[][] = [];
  const onResponse = async (r: Response) => {
    if (!/ledger/i.test(r.url()) || !/json/i.test(r.headers()['content-type'] || '')) return;
    const names = ledgerNames(await r.json().catch(() => null));
    if (names.length) pages.push(names);
  };
  const loaded = () => [...new Set(pages.flat())];

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      app.page.on('response', onResponse);
      await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
      await app.waitText('Ledger Master');
      await app.sleep(4);
    });

    await test.step('2. Count the rows loaded at first', async () => {
      halt(app);
      await app.note(`First answer: ${pages[0]?.length ?? 0} ledgers`);
      expect(pages.length, 'the list was loaded from the server').toBeGreaterThan(0);
      expect(pages[0].length, 'The list loads 20 rows per page').toBe(PAGE);
    });

    await test.step('3. Scroll to the bottom so page 2 loads; count again', async () => {
      await scrollToEnd(app, () => pages.length, 1);
      halt(app);
      await app.note(`After one scroll: ${pages.length} answers, ${loaded().length} ledgers`);
      expect(pages.length, 'page 2 is loaded when scrolled to the bottom').toBeGreaterThan(1);
      expect(pages[1].length, 'page 2 has at most 20 rows').toBeLessThanOrEqual(PAGE);
      expect(loaded().length, 'the list now holds more than one page').toBeGreaterThan(PAGE);
      // go on to the end of the list: every ledger of the company (the total the exports must hold)
      await scrollToEnd(app, () => pages.length, 500);
      await app.note(`Whole list: ${loaded().length} ledgers in ${pages.length} answers`);
    });

    await test.step('4. Click Export > Excel; open the file and count rows', async () => {
      const text = norm(rs.fileText(await exportList(app, 'Excel')));
      const all = loaded();
      const missing = all.filter((n) => !text.includes(norm(n)));
      await app.note(`Excel: ${text.split('\n').length} lines; ledgers missing: ${missing.length} ${missing.slice(0, 10).join(', ')}`);
      halt(app);
      expect(all.length).toBeGreaterThan(PAGE);
      expect(missing, 'Excel contains every ledger (up to 9999), not only the visible page').toEqual([]);
    });

    await test.step('5. Click Export > PDF; open the file and count rows', async () => {
      const text = norm(rs.fileText(await exportList(app, 'PDF'))).replace(/\s+/g, '');
      const all = loaded();
      const missing = all.filter((n) => !text.includes(norm(n).replace(/\s+/g, '')));
      await app.note(`PDF: ledgers missing: ${missing.length} ${missing.slice(0, 10).join(', ')}`);
      halt(app);
      expect(missing, 'PDF contains every ledger (up to 9999), not only the visible page').toEqual([]);
      await os.home(app);
    });
  } finally {
    app.page.off('response', onResponse);
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});

const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const norm = (s: string) => s.toLowerCase();

/** Ledger names in a server answer: the largest array of objects that have a ledger-name field. */
function ledgerNames(body: unknown): string[] {
  let best: string[] = [];
  const walk = (v: unknown, depth: number) => {
    if (depth > 4 || v === null || typeof v !== 'object') return;
    if (Array.isArray(v)) {
      const names = v.map((o) => {
        if (!o || typeof o !== 'object') return '';
        const k = Object.keys(o).find((x) => /^ledger_?name$/i.test(x));
        return k ? String((o as Record<string, unknown>)[k] ?? '').trim() : '';
      }).filter(Boolean);
      if (names.length > best.length) best = names;
      v.slice(0, 3).forEach((x) => walk(x, depth + 1));
      return;
    }
    Object.values(v as Record<string, unknown>).forEach((x) => walk(x, depth + 1));
  };
  walk(body, 0);
  return best;
}

/** Scroll the list's grid to its bottom until no new page is loaded (at most `max` new pages). */
async function scrollToEnd(app: App, count: () => number, max: number): Promise<void> {
  for (let i = 0; i < max; i++) {
    const before = count();
    await app.page.evaluate(() => {
      const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
      if (v) v.scrollTop = v.scrollHeight;
    });
    let grew = false;
    for (let t = 0; t < 24 && !grew; t++) { await app.page.waitForTimeout(250); grew = count() > before; }
    if (!grew) break;
  }
}

/** Export > Excel / PDF of the Ledger Master list; returns the downloaded file. */
async function exportList(app: App, kind: 'Excel' | 'PDF'): Promise<string> {
  const icon = `xpath=(//*[(@title="${kind}" or @title="Export ${kind}" or @title="Export To ${kind}" or @ngbtooltip="${kind}") and not(ancestor::ngb-modal-window)])[1]`;
  if (!(await app.page.locator(icon).count())) {
    await app.click('xpath=(//*[self::button or self::a][contains(normalize-space(),"Export")][not(ancestor::ngb-modal-window)])[1]', { note: 'Export' });
    await app.sleep(1);
    await app.download(`xpath=(//*[self::a or self::button or self::li][normalize-space()="${kind}"])[1]`, { note: `Export > ${kind}`, timeoutMs: 90000 });
  } else {
    await app.download(icon, { note: `Export > ${kind}`, timeoutMs: 90000 });
  }
  return String(app.vars.download ?? '');
}
