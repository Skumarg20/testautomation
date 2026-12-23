// TC_CACC_041: Batch-wise Stock Report 'All Stock' redirects to Stock Summary (MB fix)   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:304145, jira:MBC-12335 (zero batches shown instead of redirecting).
// Test data the script makes itself: in QA Chemist, a NEW batch (QB_<time>) of QA_BATCH_ITEM bought today, 10 at rate 50
// from QA_SUPPLIER (lib/testData ensureItem + buyBatch), so the ticked item company has a batch with stock 10.
// Data notes: company QA Chemist (the sheet's). The item company of QA_BATCH_ITEM is read from the Item List
// (barcodeSteps.itemListValue). Batch-Wise Stock route /report/stocksummary/sm-batchwise, Stock Summary sm-default
// (backend/knowledge/inventory.yaml).
// QUESTION (sheet: UNVERIFIED): the exact place of the 'All Stock' button; it is clicked by its caption.
// Destructive: creates one purchase bill (and the item / supplier when missing) in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as bs from '../../lib/barcodeSteps';
import * as td from '../../lib/testData';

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
/** In the open 'Select Agency' window: tick `names` (lib/barcodeSteps tickInPicker, by any cell with exactly that text),
 *  or every row with its 'Select All' box when `names` is 'all'; then Ok. TODO live: the Select All box. */
async function selectAgency(app: App, names: string[] | 'all'): Promise<void> {
  await app.waitText('Select Agency');
  await app.sleep(2);
  if (names === 'all') {
    await app.click('xpath=((//ngb-modal-window)[last()]//*[contains(@class,"ag-header")]//*[contains(@class,"checkbox") or @type="checkbox"] | (//ngb-modal-window)[last()]//label[contains(normalize-space(.),"Select All")])[1]', { insideModal: true, note: 'Select All' });
    await app.sleep(1);
  } else {
    for (const n of names) await bs.tickInPicker(app, n);
  }
  await bs.pickerOk(app);
}
// ---------------------------------------------------------------- end of local helpers

test("Batch-wise Stock Report 'All Stock' redirects to Stock Summary (MB fix)",
  { tag: ['@TC_CACC_041', '@p2', '@reports', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_041', createsData: true });
  const ITEM = 'QA_BATCH_ITEM';
  const batch = os.freshName('QB');
  const QTY = 10;
  let company = '';

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany('QA Chemist');
    await td.ensureItem(app, ITEM);
    await td.buyBatch(app, { item: ITEM, batch, mmyy: '1228', qty: QTY, supplier: 'QA_SUPPLIER' });
    company = await bs.itemListValue(app, ITEM, 'Company');
    expect(company, `the item company of ${ITEM} is read`).toBeTruthy();
  });

  await test.step("2-3. Click Report in the left menu ('Combined Report'); click the 'Inventory Report' tab", async () => {
    await combinedReport(app, 'Inventory Report');
  });

  await test.step("4. Click 'Batch Wise Stock'", async () => {
    await reportEntry(app, 'Batch Wise Stock');
  });

  await test.step("5. In 'Select Agency' tick the item companies, click Ok", async () => {
    await selectAgency(app, [company]);
    await app.sleep(3);
    const g = await readAll(app);
    await app.screenshot('TC_CACC_041_batchwise');
    expect(g.rows.some((r) => r._text.includes(batch)), `the batch-wise report lists the own batch ${batch}`).toBe(true);
  });

  await test.step("6. Click 'All Stock'", async () => {
    const before = app.page.url();
    await app.click('xpath=//*[(self::button or self::a or self::span or self::label) and normalize-space(.)="All Stock"][not(ancestor::nav)]', { note: 'All Stock' });
    await app.sleep(6);
    await app.screenshot('TC_CACC_041_allstock');
    const url = app.page.url();
    await app.note(`All Stock: ${before} -> ${url}`);
    expect(url, 'the page redirects to the Stock Summary Report').toMatch(/stocksummary\/sm-default|stocksummary(?!\/sm-batchwise)/i);
    expect(await pageText(app), 'the Stock Summary Report is shown').toMatch(/Stock Summary/i);
    const g = await readAll(app);
    const items = g.rows.filter((r) => !/total/i.test(r._text) && cell(r, /closing/i));
    expect(items.length, 'the Stock Summary has rows').toBeGreaterThan(0);
    const own = g.rows.find((r) => r._text.includes(ITEM));
    expect(own, `${ITEM} is listed`).toBeTruthy();
    expect(os.num(cell(own, /closing/i)), `${ITEM} shows its stock (at least the own ${QTY})`).toBeGreaterThanOrEqual(QTY);
    // MBC-12335: the batch rows with 0 stock were shown instead; a batch row (one with a Batch cell) of 0 must not be there
    const zero = g.rows.filter((r) => cell(r, /batch/i) !== '' && os.num(cell(r, /closing/i)) === 0);
    expect(zero.map((r) => r._text), 'it does not show zero batches').toEqual([]);
  });

  await os.home(app);
});
