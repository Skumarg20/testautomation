// TC_CACC_037: Sales Analysis with credit notes shows the same quantity in summary and detail   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:303027, support:cluster:sale:sale_return:4.
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_037_<time>) with a credit sale bill of
// 1,000 (20 x QA_Item_Exempt at 50) and a manual sale return (credit note) of 300 (6 x QA_Item_Exempt) of the same item,
// both today (lib/outstandingSteps saleBill / saleReturn, seen live).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). The quantity totals are of the
// whole period (company-wide) and compared Summary vs Detailed, both read at run time; QA_Item_Exempt must be in both.
// QUESTION: the exact criteria captions for company-item (sheet: UNVERIFIED); Criteria 1 = Company, Criteria 2 = Item and
// the 'Credit Note' option = All are taken from the sheet's words.
// TODO live: criteria captions / option texts, the Detailed report type, the Qty column caption.
// Destructive: creates one ledger, one sale bill and one sale return in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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

test('Sales Analysis with credit notes shows the same quantity in summary and detail',
  { tag: ['@TC_CACC_037', '@p2', '@reports', '@sale-analysis'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_037', createsData: true });
  const party = os.freshName('QA_Party_CACC_037');
  let summaryQty = 0;
  let summaryItemQty = 0;

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    const bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the sale bill is saved').toBeTruthy();
    const cn = await os.saleReturn(app, party, 300);
    expect(cn, 'the sale return / credit note is saved').toBeTruthy();
  });

  await test.step("2-3. Click Report in the left menu ('Combined Report'); click the 'Inventory Report' tab", async () => {
    await combinedReport(app, 'Inventory Report');
  });

  await test.step("4. Click 'Sales Analysis'", async () => {
    await reportEntry(app, 'Sales Analysis');
    await app.waitText('Template');
  });

  await test.step('5. Choose company-item criteria and include Credit Note (option = All)', async () => {
    await choose(app, 'Duration', /this\s*month|current\s*month/i);
    await choose(app, 'Criteria 1', /company|agency/i);
    await choose(app, 'Criteria 2', /^item|product/i);
    await choose(app, 'Credit Note', /^all$/i);
  });

  await test.step('6. Click OK, view Summary, note the quantity total', async () => {
    await choose(app, 'Report Type', /summary/i);
    await analysisOk(app);
    const g = await readAll(app);
    await app.screenshot('TC_CACC_037_summary');
    await app.note(`Summary columns ${JSON.stringify(g.heads)}`);
    expect(g.heads.some((h) => /qty|quantity/i.test(h)), 'the Summary has a quantity column').toBe(true);
    summaryQty = qtyOf(totalOf(g.rows));
    summaryItemQty = g.rows.filter((r) => r._text.includes(os.ITEM) && !/total/i.test(r._text)).reduce((s, r) => s + qtyOf(r), 0);
    await app.note(`Summary quantity total ${summaryQty}; ${os.ITEM} ${summaryItemQty}`);
    expect(g.rows.some((r) => r._text.includes(os.ITEM)), `${os.ITEM} (sold and returned) is in the Summary`).toBe(true);
  });

  await test.step('7. Click Detail and add up the quantity', async () => {
    await app.click('xpath=//*[(self::button or self::a) and contains(normalize-space(.),"Change Criteria")]', { optional: true, note: 'Back to the criteria (Change Criteria)' });
    await app.sleep(2);
    await choose(app, 'Report Type', /detail/i);
    await analysisOk(app);
    const g = await readAll(app);
    await app.screenshot('TC_CACC_037_detail');
    const lines = g.rows.filter((r) => !/total/i.test(r._text));
    const detailQty = lines.reduce((s, r) => s + qtyOf(r), 0);
    const detailItemQty = lines.filter((r) => r._text.includes(os.ITEM)).reduce((s, r) => s + qtyOf(r), 0);
    await app.note(`Detail quantity sum ${detailQty}; ${os.ITEM} ${detailItemQty}`);
    expect(detailQty, 'the quantity total in Summary equals the Detailed report').toBe(summaryQty);
    expect(detailItemQty, `${os.ITEM}: Summary quantity = Detailed quantity`).toBe(summaryItemQty);
  });

  await os.home(app);
});
