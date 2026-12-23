// TC_CACC_044: Stock Summary parameter wise does not show negative stock when the item has stock   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: support:cluster:stock:stock_report:5, careportal:307767; report placeholders
// StockSummaryParameterDefault 'ssp-default' / StockSummaryParameterDetail 'ssp-detail'.
// Test data the script makes itself: one purchase bill of 2 x QA_Shirt Blue / L in QA Garment (barcodeSteps.garmentPurchase,
// supplier QA_Supplier_Reg), so at least that variant has stock from this run. The stock of every variant is then read in
// the item search of a new sale bill (barcodeSteps.variantStock, steps of the passing reports/TC_GARM_106) and is the
// figure the report must show.
// Data notes: company QA Garment (the sheet's; 'Parameters wise Inventory' = Yes there, checked with assertSetting).
// QA_Shirt and its variants are the QA data of backend/config/qa_data.json. The report rows are matched to the item search
// by their quantities (the report shows colour / size, the item search the barcode).
// TODO live: Stock Summary Parameter wise entry (route /report/stock-parameter), its company filter, the detail view.
// Destructive: creates one purchase bill in the QA company (kept: it only adds stock).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as bs from '../../lib/barcodeSteps';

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

/** Closing quantities of the QA_Shirt parameter rows of a read grid (rows naming a colour or size under the item). */
function paramQty(rows: Row[], item: string): number[] {
  const i = rows.findIndex((r) => r._text.includes(item));
  if (i < 0) return [];
  const out: number[] = [];
  for (const r of rows.slice(i)) {
    if (out.length && (/total/i.test(r._text) || (cell(r, /item|product/i) && !r._text.includes(item)))) break;
    const q = cell(r, /closing/i);
    if (q !== '' && /blue|black|red|white|\b(s|m|l|xl)\b/i.test(r._text)) out.push(signed(q));
  }
  return out;
}
// ---------------------------------------------------------------- end of local helpers

test('Stock Summary parameter wise does not show negative stock when the item has stock',
  { tag: ['@TC_CACC_044', '@p2', '@reports', '@stock', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_044', createsData: true });
  const ITEM = bs.SHIRT;
  let stock: Record<string, number> = {};
  let summary: number[] = [];

  // precondition data: QA Garment, Parameters wise Inventory = Yes, 2 x Blue / L bought now
  await app.useCompany(bs.GARMENT);
  await app.assertSetting('Parameters wise Inventory = Yes');
  await bs.garmentPurchase(app, [{ size: 'L', color: 'Blue', qty: 2 }]);

  await test.step('1. Open Sale > Bill > Create (F2), type QA_Shirt in the item search and note the stock of each variant; press Esc without saving', async () => {
    stock = await bs.variantStock(app, ITEM);
    expect(Object.keys(stock).length, 'the variants of QA_Shirt are shown with their stock').toBeGreaterThan(0);
    expect(Object.values(stock).some((q) => q >= 2), 'the variant bought now has stock').toBe(true);
  });

  await test.step('2. Open Report > Inventory Report > Stock Summary Parameter wise', async () => {
    await combinedReport(app, 'Inventory Report');
    await reportEntry(app, 'Stock Summary Parameter wise');
  });

  await test.step('3. Select all companies / agencies and click Ok', async () => {
    await selectAgency(app, 'all');
    await app.sleep(4);
  });

  await test.step('4. Find QA_Shirt and its parameter rows (colour / size)', async () => {
    const g = await readAll(app);
    await app.screenshot('TC_CACC_044_summary');
    summary = paramQty(g.rows, ITEM);
    await app.note(`Parameter rows of ${ITEM} (closing): ${JSON.stringify(summary)}`);
    expect(summary.length, `${ITEM} has parameter rows`).toBeGreaterThan(0);
  });

  let detail: number[] = [];
  await test.step('5. Open the detail view of QA_Shirt', async () => {
    await app.click(`xpath=(//div[@role="gridcell"][normalize-space()="${ITEM}"])[1]`, { note: ITEM });
    await app.press('Enter', { note: 'Detail view' });
    await app.sleep(5);
    const g = await readAll(app);
    await app.screenshot('TC_CACC_044_detail');
    detail = paramQty(g.rows, ITEM);
    if (!detail.length) detail = g.rows.filter((r) => cell(r, /closing/i) !== '' && !/total/i.test(r._text)).map((r) => signed(cell(r, /closing/i)));
    await app.note(`Detail view quantities: ${JSON.stringify(detail)}`);
  });

  await test.step("6. Compare each parameter row's closing quantity with the stock noted in step 1", async () => {
    const withStock = Object.values(stock).filter((q) => q > 0).sort((x, y) => x - y);
    const shown = summary.filter((q) => q !== 0).sort((x, y) => x - y);
    expect(summary.filter((q) => q < 0), 'no parameter row of QA_Shirt shows a negative quantity').toEqual([]);
    expect(shown, 'every variant with stock shows the same positive quantity as the item search').toEqual(withStock);
    expect(summary.reduce((s, q) => s + q, 0), 'the sum of the parameter rows equals the item stock seen in item search')
      .toBe(Object.values(stock).reduce((s, q) => s + q, 0));
    expect([...detail].filter((q) => q !== 0).sort((x, y) => x - y), 'the detail view shows the same quantities as the summary').toEqual(shown);
  });

  await os.home(app);
});
