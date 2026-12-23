// TC_CACC_033: Company and party wise sale report shows Total Sale, Gross Amount, Item Dis, Goods Value, Bill Discount   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: onedrive Custome_Sales_Report_v1.1 (columns; Change Criteria, Configure, Monthly,
// Quarterly, Daily).
// Test data the script makes itself: two NEW Bill-By-Bill debtors (QA_Party_CACC_033A/B_<time>) with one credit sale bill
// each today: 1,000 and 500 of QA_Item_Exempt (0% GST, no discount), so each party's Total Sale / Goods Value is 1,000 /
// 500 and both are grouped under the item company of QA_Item_Exempt (read from the Item List, barcodeSteps.itemListValue).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General).
// QUESTION: the sheet asks for items of two item companies; the QA company has one known saleable 0% item
// (QA_Item_Exempt), so both bills are of its company. QUESTION (sheet: UNVERIFIED): the exact menu name of the company
// and party wise view in the web; it is looked for as an entry naming 'Company' and 'Party'.
// TODO live: the Sale Register custom report entry, its view chooser, the Monthly / Quarterly / Daily buttons.
// Destructive: creates two ledgers and two sale bills in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as bs from '../../lib/barcodeSteps';
import { MONTHS } from '../../lib/render';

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
// Sales Analysis (SaleAnalysisReportComponent + SaleAnalysisCriteriaComponent, routes /report/sale-analysis[/sale-report
// [/sale-invoice-report]], backend/knowledge/sale.yaml): Duration, Template, Report Type, Criteria 1-4, OK / F10.
// TODO live: every box below is found by its caption (a select after the caption text); not recorded yet.

/** The select that follows the caption `label` (outside the side menu). */
const SEL_AFTER = (label: string) => `xpath=(//*[normalize-space(text())="${label}" or normalize-space(text())="${label} :" or normalize-space(text())="${label}:"][not(ancestor::nav)]/following::select[1])[1]`;

/** Options of the select after `label`. */
async function optionsOf(app: App, label: string): Promise<string[]> {
  return (await app.page.locator(SEL_AFTER(label)).evaluate((s) => [...(s as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [])) as string[];
}

/** Choose in the select after `label` the first option matching `want`; returns the option chosen. */
async function choose(app: App, label: string, want: RegExp): Promise<string> {
  const opts = await optionsOf(app, label);
  const hit = opts.find((o) => want.test(o));
  if (!hit) throw new Error(`${label}: no option ${want} in ${JSON.stringify(opts)}`);
  await app.select(SEL_AFTER(label), hit, { note: `${label} = ${hit}` });
  await app.sleep(1.5);
  return hit;
}

/** OK (or F10) of the criteria screen; waits for the report grid. */
async function analysisOk(app: App): Promise<void> {
  await app.click('xpath=//button[normalize-space(.)="OK" or normalize-space(.)="Ok" or contains(normalize-space(.),"F10")][not(ancestor::nav)]', { note: 'OK (F10)' });
  await app.sleep(6);
  await app.assertVisible('xpath=//div[@role="row"][@row-index]', { note: 'the report rows are shown' });
}

/** Report in the left menu > Inventory Report > Sales Analysis: the criteria screen. */
async function openSalesAnalysis(app: App): Promise<void> {
  await combinedReport(app, 'Inventory Report');
  await reportEntry(app, 'Sales Analysis');
  await app.waitText('Template');
}

/** The grand total row of a read grid (a row naming 'Grand Total', else 'Total'). */
const totalOf = (rows: Row[]) => rows.find((r) => /grand\s*total/i.test(r._text)) || rows.find((r) => /\btotal\b/i.test(r._text));

/** The amount of a row: its Amount / Net Amount / Value / Sale column. */
const amountOf = (r: Row | undefined) => os.num(cell(r, /net\s*amount|^amount|amount$|value|total\s*sale|^sale/i));

/** The quantity of a row: its Qty / Quantity column. */
const qtyOf = (r: Row | undefined) => os.num(cell(r, /qty|quantity/i));
// ---------------------------------------------------------------- end of local helpers

test('Company and party wise sale report shows Total Sale, Gross Amount, Item Dis, Goods Value, Bill Discount',
  { tag: ['@TC_CACC_033', '@p2', '@reports', '@sale-register'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_033', createsData: true });
  const a = os.freshName('QA_Party_CACC_033A');
  const b = os.freshName('QA_Party_CACC_033B');
  const amounts: Record<string, number> = { [a]: 1000, [b]: 500 };
  let company = '';
  let total = 0;
  let g: { heads: string[]; rows: Row[] } = { heads: [], rows: [] };

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    await os.saleBill(app, a, amounts[a], { create: true });
    await os.saleBill(app, b, amounts[b], { create: true });
    company = await bs.itemListValue(app, os.ITEM, 'Company');
    expect(company, `the item company of ${os.ITEM} is read from the Item List`).toBeTruthy();
  });

  await test.step("2-3. Click Report in the left menu ('Combined Report'); click the 'Inventory Report' tab", async () => {
    await combinedReport(app, 'Inventory Report');
  });

  await test.step('4. Open the Sale Register custom report', async () => {
    await reportEntry(app, 'Sale Register', 'Columnar Report');
    await app.waitText('Sale Register');
  });

  await test.step('5. Choose the company and party wise view', async () => {
    await app.click('xpath=//*[(self::a or self::button or self::li or self::span or self::option or self::label)][contains(normalize-space(.),"Company") and contains(normalize-space(.),"Party")][not(ancestor::nav)]', { note: 'Company and party wise view' });
    await app.sleep(5);
  });

  await test.step('6. Read the column headers', async () => {
    g = await readAll(app);
    await app.screenshot('TC_CACC_033_view');
    await app.note(`Columns: ${JSON.stringify(g.heads)}`);
    for (const c of ['Company', 'Party', 'Total Sale', 'Gross Amount', 'Item Dis', 'Goods Value', 'Bill Discount']) {
      expect(hasColumn(g.heads, c), `column ${c}`).toBe(true);
    }
    for (const p of [a, b]) {
      const r = g.rows.find((x) => x._text.includes(p));
      expect(r, `${p} is listed`).toBeTruthy();
      expect(os.num(cell(r, /total\s*sale/i)), `${p}: Total Sale ${amounts[p]}`).toBe(amounts[p]);
      expect(os.num(cell(r, /goods\s*value/i)), `${p}: Goods Value ${amounts[p]}`).toBe(amounts[p]);
      expect(os.num(cell(r, /item\s*dis/i)), `${p}: Item Dis 0`).toBe(0);
      expect(os.num(cell(r, /bill\s*dis/i)), `${p}: Bill Discount 0`).toBe(0);
      // grouped under the company: the row's Company, or the nearest company row above it
      const i = g.rows.indexOf(r!);
      const own = cell(r, /^company$/i) || [...g.rows.slice(0, i)].reverse().map((x) => cell(x, /^company$/i)).find((v) => v) || '';
      expect(own, `${p} is grouped under its item company ${company}`).toBe(company);
    }
    total = os.num(cell(totalOf(g.rows), /total\s*sale/i));
    expect(total, 'the grand total includes the own bills').toBeGreaterThanOrEqual(1500);
  });

  await test.step('7-8. Click Monthly, then Quarterly, then Daily; compare the grand total after each', async () => {
    const groups: Record<string, RegExp> = { Monthly: new RegExp(MONTHS[new Date().getMonth()], 'i'), Quarterly: /\bQ[1-4]\b|quarter/i, Daily: new RegExp(os.todayDash()) };
    for (const v of ['Monthly', 'Quarterly', 'Daily']) {
      await app.click(`xpath=//*[(self::button or self::a or self::label or self::span) and normalize-space(.)="${v}"][not(ancestor::nav)]`, { note: v });
      await app.sleep(5);
      const gv = await readAll(app);
      await app.screenshot(`TC_CACC_033_${v}`);
      expect(`${gv.heads.join(' ')} ${gv.rows.map((r) => r._text).join(' ')}`, `${v}: the rows are regrouped (${groups[v]})`).toMatch(groups[v]);
      expect(os.num(cell(totalOf(gv.rows), /total\s*sale/i)), `${v}: the grand total does not change (${total})`).toBe(total);
      expect(gv.rows.some((r) => r._text.includes(a)) && gv.rows.some((r) => r._text.includes(b)), `${v}: the own parties are still listed`).toBe(true);
    }
  });

  await os.home(app);
});
