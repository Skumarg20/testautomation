// TC_CACC_040: Item summary drill-down offers Batch Wise, Monthly and Quarterly views   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:299648 (Date, Batch Wise, Monthly, Quarterly).
// Test data the script makes itself: in QA Chemist, a NEW batch (QB_<time>) of QA_BATCH_ITEM bought today, 10 at rate 50
// from QA_SUPPLIER (lib/testData ensureItem + buyBatch; the item / supplier are created when missing). So the batch's
// closing stock is 10 and this month has an inward movement of the item.
// Data notes: company QA Chemist (the sheet's; batch-wise stock). Stock Summary route /report/stocksummary/sm-default.
// QUESTION: the sheet's period 01-03 .. 31-03 (careportal example) has no movement the test can make (March of this
// financial year is in the future, last March is a closed year), so the Date window is set to this month (1st .. today),
// which holds the own purchase.
// TODO live: Enter on the item row, the Date window (rs.reportDates), the Batch Wise / Monthly / Quarterly buttons and Back.
// Destructive: creates one purchase bill (and the item / supplier when missing) in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';
import * as td from '../../lib/testData';
import { MONTHS, dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local helpers
/** Report (left menu): the 'Combined Report' window, tabs Accounts Report / Inventory Report / Statutory Report (as the
 *  passing gst/TC_CACC_060: openScreen('report'), then the tab and the entry by their text). */
async function combinedReport(app: App, tab?: string): Promise<void> {
  await os.home(app);
  await app.openScreen('report', { note: "Report in the left menu: the 'Combined Report' window" });
  await app.waitText('Accounts Report');
  await app.sleep(2);
  if (tab) {
    await app.clickText(tab, { note: `Tab '${tab}'` });
    await app.sleep(2);
  }
}

/** Click the entry `name` of the open Combined Report; with `section`, the first one after that heading (the same
 *  words are also in the side menu). TODO live: the section headings are taken from the sheet / careportal. */
async function reportEntry(app: App, name: string, section?: string): Promise<void> {
  const own = `not(ancestor::nav) and not(ancestor::*[contains(@class,"sidebar") or contains(@class,"side-menu")])`;
  const xp = section
    ? `xpath=//*[normalize-space(text())="${section}"]/following::*[normalize-space(text())="${name}"][${own}]`
    : `xpath=//*[normalize-space(text())="${name}"][${own}]`;
  await app.click(xp, { note: section ? `${section} > ${name}` : name });
  await app.sleep(4);
}

/** The text of the page outside the windows (titles, captions), spaces collapsed. */
async function pageText(app: App): Promise<string> {
  return ((await app.page.evaluate(() => {
    const c = document.body.cloneNode(true) as HTMLElement;
    c.querySelectorAll('ngb-modal-window, nav, .sidebar').forEach((e) => e.remove());
    return c.innerText || c.textContent || '';
  }).catch(() => '')) as string).replace(/\s+/g, ' ');
}
type Row = Record<string, string>;

/**
 * Every row of the report grid (on the page, or in the top window), scrolled down and to the right so every row and
 * column is drawn (the grids draw only what is in view). Each row is keyed by its header text (as shown), by
 * 'col:<col-id>', and '_text' holds the whole row. Rows of a second grid (e.g. the Grand Total grid) come after.
 */
async function readAll(app: App, where: 'page' | 'modal' = 'page'): Promise<{ heads: string[]; rows: Row[] }> {
  const out = (await app.page.evaluate(async (inModal) => {
    const root: ParentNode = inModal
      ? ([...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop() || document)
      : document;
    const mine = (e: Element) => inModal || !e.closest('ngb-modal-window');
    const roots = [...root.querySelectorAll('.ag-root')];
    const heads: Record<string, string> = {};
    const rows: Record<string, Record<string, string>> = {};
    const grab = () => {
      root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        if (!mine(h)) return;
        const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t) heads[h.getAttribute('col-id')!] = t;
      });
      root.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (!mine(r) || r.closest('.ag-header')) return;
        const k = `${roots.indexOf(r.closest('.ag-root') as Element)}:${r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : ''}${r.getAttribute('row-index')}`;
        rows[k] = rows[k] || {};
        r.querySelectorAll('[col-id]').forEach((c) => {
          const t = ((c as HTMLElement).innerText || '').trim();
          if (t) rows[k][c.getAttribute('col-id')!] = t;
        });
      });
    };
    grab();
    const vs = ([...root.querySelectorAll('.ag-body-viewport')] as HTMLElement[]).filter(mine);
    const hs = ([...root.querySelectorAll('.ag-center-cols-viewport, .ag-header-viewport, .ag-body-horizontal-scroll-viewport')] as HTMLElement[]).filter(mine);
    for (const v of vs.slice(0, 2)) {
      for (let y = 0; y <= v.scrollHeight + 300; y += 300) {
        v.scrollTop = y;
        const wide = Math.max(v.scrollWidth, ...hs.map((h) => h.scrollWidth));
        for (let x = 0; x <= wide + 500; x += 500) {
          v.scrollLeft = x;
          hs.forEach((h) => { h.scrollLeft = x; });
          await new Promise((r) => setTimeout(r, 200));
          grab();
        }
        v.scrollLeft = 0;
        hs.forEach((h) => { h.scrollLeft = 0; });
      }
      v.scrollTop = 0;
    }
    const order = (k: string) => { const [a, b] = k.split(':'); return Number(a) * 1e6 + (b.startsWith('f') ? 5e5 : 0) + Number(b.replace('f', '')); };
    return { heads, rows: Object.keys(rows).sort((a, b) => order(a) - order(b)).map((k) => rows[k]) };
  }, where === 'modal')) as { heads: Record<string, string>; rows: Record<string, string>[] };
  const rows = out.rows.filter((r) => Object.keys(r).length).map((r) => {
    const o: Row = { _text: Object.values(r).join(' | ') };
    for (const [id, v] of Object.entries(r)) {
      o[`col:${id}`] = v;
      if (out.heads[id]) o[out.heads[id]] = v;
    }
    return o;
  });
  return { heads: Object.values(out.heads), rows };
}

/** The value of the first column whose header matches `head` ('' when the row has none). */
const cell = (r: Row | undefined, head: RegExp): string => {
  if (!r) return '';
  const k = Object.keys(r).find((h) => !h.startsWith('col:') && h !== '_text' && head.test(h));
  return k ? r[k] : '';
};

/** '1,500.00 Cr' -> -1500, '1,500.00 Dr' / '1500' -> 1500, '' -> 0 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);

/** Is a column with this caption shown ('₹ Debit' counts as Debit, 'Voucher No.' as Voucher No)? */
const normHead = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const hasColumn = (heads: string[], name: string) => heads.some((h) => normHead(h) === normHead(name));

/** Does the text show the amount `n` (any thousands separators, 2 decimals or none)? */
const hasAmount = (text: string, n: number) => (text.replace(/,/g, '').match(/\d+(\.\d+)?/g) || []).some((x) => Math.abs(parseFloat(x) - Math.abs(n)) < 0.005);

/** Is `n` the row's Debit or Credit amount? */
const inDrCr = (r: Row | undefined, n: number) => [/debit/i, /credit/i].some((h) => Math.abs(os.num(cell(r, h)) - n) < 0.005);
/** A row of the open Trial Balance by its first-column text (col-ids Debit / Credit, reports/TC_CACC_012 and 020); the
 *  grid is read whole (readAll scrolls it), so a ledger far down is found too. */
const TB_ROW = (name: string) => `xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${name}"]])[1]`;
async function tbRow(app: App, name: string): Promise<{ debit: number; credit: number; shown: boolean }> {
  const g = await readAll(app);
  const r = g.rows.find((x) => Object.entries(x).some(([k, v]) => k !== '_text' && v.trim() === name));
  const debit = os.num(r?.['col:Debit']);
  const credit = os.num(r?.['col:Credit']);
  await app.note(`Trial Balance ${name}: shown ${!!r}, Debit ${debit}, Credit ${credit}`);
  return { debit, credit, shown: !!r };
}

/** 'Expand All' of the Trial Balance (it remembers its last state, so it may be expanded already). */
async function expandAll(app: App): Promise<void> {
  if (await app.page.locator('xpath=//button[contains(normalize-space(),"Collapse All")]').isVisible().catch(() => false)) return;
  await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { note: 'Expand All' });
  await app.sleep(3);
}

/** Grand Total Debit and Credit of the open Trial Balance. */
async function tbGrandTotal(app: App): Promise<{ debit: number; credit: number }> {
  const t = await tbRow(app, 'Grand Total');
  expect(t.shown, 'the Trial Balance shows its Grand Total row').toBe(true);
  return { debit: t.debit, credit: t.credit };
}

/** Scroll the report grid down until a cell with exactly `name` is drawn; true when found. */
async function scrollToRow(app: App, name: string): Promise<boolean> {
  return Boolean(await app.page.evaluate(async (n) => {
    const has = () => [...document.querySelectorAll('[role=gridcell]')].some((c) => !c.closest('ngb-modal-window') && ((c as HTMLElement).innerText || '').trim() === n);
    const v = [...document.querySelectorAll('.ag-body-viewport')].find((e) => !e.closest('ngb-modal-window')) as HTMLElement | undefined;
    if (has() || !v) return has();
    for (let y = 0; y <= v.scrollHeight; y += 250) {
      v.scrollTop = y;
      await new Promise((r) => setTimeout(r, 200));
      if (has()) return true;
    }
    return false;
  }, name));
}

/** A view button of the item summary (Batch Wise / Monthly / Quarterly), then its rows. */
async function itemView(app: App, name: string): Promise<{ heads: string[]; rows: Row[] }> {
  await app.click(`xpath=//*[(self::button or self::a or self::span) and normalize-space(.)="${name}"][not(ancestor::nav)][not(ancestor::ngb-modal-window)]`, { note: name });
  await app.sleep(5);
  const g = await readAll(app);
  await app.screenshot(`TC_CACC_040_${name.replace(/\s+/g, '')}`);
  await app.note(`${name}: ${JSON.stringify(g.heads)} ${JSON.stringify(g.rows.map((r) => r._text).slice(0, 20))}`);
  return g;
}

/** Back (button or Esc) to the item summary. */
async function back(app: App): Promise<void> {
  await app.click('xpath=//*[(self::button or self::a) and (normalize-space(.)="Back" or @title="Back")][not(ancestor::ngb-modal-window)]', { note: 'Back' });
  await app.sleep(4);
}
// ---------------------------------------------------------------- end of local helpers

test('Item summary drill-down offers Batch Wise, Monthly and Quarterly views',
  { tag: ['@TC_CACC_040', '@p2', '@reports', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_040', createsData: true });
  const ITEM = 'QA_BATCH_ITEM';
  const batch = os.freshName('QB');
  const QTY = 10;
  const first = dmy(new Date(today().getFullYear(), today().getMonth(), 1));
  const month = MONTHS[today().getMonth()];

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany('QA Chemist');
    await td.ensureItem(app, ITEM);
    await td.buyBatch(app, { item: ITEM, batch, mmyy: '1228', qty: QTY, supplier: 'QA_SUPPLIER' });
  });

  await test.step("2-3. Click Report in the left menu ('Combined Report'); click the 'Inventory Report' tab", async () => {
    await combinedReport(app, 'Inventory Report');
  });

  await test.step("4. Click 'Stock Summary', press Enter on the item", async () => {
    await reportEntry(app, 'Stock Summary');
    await app.waitText('Stock Summary');
    expect(await scrollToRow(app, ITEM), `${ITEM} is in the Stock Summary`).toBe(true);
    await app.click(`xpath=(//div[@role="gridcell"][normalize-space()="${ITEM}"])[1]`, { note: ITEM });
    await app.press('Enter', { note: `Enter on ${ITEM}` });
    await app.sleep(5);
    await app.waitText(ITEM);
  });

  await test.step('5. Click Date, From 01-03, To 31-03, click Ok', async () => {
    // QUESTION (header): this month instead of March
    await rs.reportDates(app, first, os.todayDash());
  });

  await test.step("6. Click 'Batch Wise'", async () => {
    const g = await itemView(app, 'Batch Wise');
    expect(await pageText(app), 'the Batch-wise Stock Summary of the item is shown').toMatch(/batch/i);
    const r = g.rows.find((x) => x._text.includes(batch));
    expect(r, `the own batch ${batch} is listed`).toBeTruthy();
    expect(os.num(cell(r, /closing/i)), `batch ${batch}: closing ${QTY}`).toBe(QTY);
  });

  await test.step("7. Go back and click 'Monthly'", async () => {
    await back(app);
    const g = await itemView(app, 'Monthly');
    const months = g.rows.filter((r) => MONTHS.some((m) => new RegExp(`\\b${m}`, 'i').test(r._text)) && !/total|opening/i.test(r._text));
    expect(months.length, 'a monthly stock summary is shown').toBeGreaterThan(0);
    for (const r of months) expect(r._text, `only the selected period (${month}) is shown`).toMatch(new RegExp(`\\b${month}`, 'i'));
    const inward = months.reduce((s, r) => s + os.num(cell(r, /inward|purchase|receipt|in\s*qty/i)), 0);
    expect(inward, `${month}: the own purchase of ${QTY} is in the inward`).toBeGreaterThanOrEqual(QTY);
  });

  await test.step("8. Go back and click 'Quarterly'", async () => {
    await back(app);
    const g = await itemView(app, 'Quarterly');
    const quarters = g.rows.filter((r) => /\bQ[1-4]\b|quarter|[A-Z][a-z]{2}\s*-\s*[A-Z][a-z]{2}/.test(r._text) && !/total|opening/i.test(r._text));
    expect(quarters.length, 'one quarterly stock summary row for the selected period').toBe(1);
    expect(os.num(cell(quarters[0], /inward|purchase|receipt|in\s*qty/i)), `the quarter holds the own purchase of ${QTY}`).toBeGreaterThanOrEqual(QTY);
  });

  await os.home(app);
});
