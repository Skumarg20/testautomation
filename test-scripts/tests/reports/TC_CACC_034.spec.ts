// TC_CACC_034: Sale Analysis report with Party-wise template and Summary / Detailed report type   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: onedrive MB_Sale_Analysis#1, Sale_Analysis_v1.1.docx#1.5, careportal:303027.
// Test data the script makes itself: two NEW Bill-By-Bill debtors (QA_Party_CACC_034A/B_<time>) with one credit sale bill
// each this month: 1,000 and 500 (0% item QA_Item_Exempt at 50, lib/outstandingSteps). So in the Party-wise Summary each
// of them has exactly one row with 1,000 / 500, and the Detailed report shows their two bills.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). The grand totals are company-wide
// and compared Summary vs Detailed (read at run time).
// TODO live: the criteria screen captions (Duration / Template / Report Type / Criteria), the option texts ('This Month',
// 'Party-wise', 'Summary', 'Detailed'), the way back to the criteria ('Change Criteria'), the column captions.
// Destructive: creates two ledgers and two sale bills in the QA company (kept).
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

test('Sale Analysis report with Party-wise template and Summary / Detailed report type',
  { tag: ['@TC_CACC_034', '@p2', '@reports', '@sale-analysis'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_034', createsData: true });
  const a = os.freshName('QA_Party_CACC_034A');
  const b = os.freshName('QA_Party_CACC_034B');
  const bills: Record<string, { no: string; amount: number }> = {};
  let summaryTotal = 0;

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    bills[a] = { no: await os.saleBill(app, a, 1000, { create: true }), amount: 1000 };
    bills[b] = { no: await os.saleBill(app, b, 500, { create: true }), amount: 500 };
  });

  await test.step("2-4. Click Report in the left menu ('Combined Report'); click the 'Inventory Report' tab; click 'Sales Analysis'", async () => {
    await openSalesAnalysis(app);
  });

  await test.step('5. Duration = this month', async () => {
    await choose(app, 'Duration', /this\s*month|current\s*month/i);
  });

  await test.step('6. Template = Party-wise', async () => {
    await choose(app, 'Template', /party/i);
  });

  await test.step('7. Report Type = Summary, click OK (or F10)', async () => {
    await choose(app, 'Report Type', /summary/i);
    await analysisOk(app);
  });

  await test.step('8. Note the grand total', async () => {
    const g = await readAll(app);
    await app.screenshot('TC_CACC_034_summary');
    await app.note(`Summary columns ${JSON.stringify(g.heads)}`);
    for (const p of [a, b]) {
      const rows = g.rows.filter((r) => r._text.includes(p));
      expect(rows.length, `Summary shows one row for ${p}`).toBe(1);
      expect(amountOf(rows[0]), `${p}: ${bills[p].amount}`).toBe(bills[p].amount);
      expect(rows[0]._text, `the Summary row of ${p} is not a bill row`).not.toContain(bills[p].no);
    }
    summaryTotal = amountOf(totalOf(g.rows));
    expect(summaryTotal, 'the Summary grand total includes the two own bills').toBeGreaterThanOrEqual(1500);
  });

  await test.step('9. Change Report Type = Detailed, click OK', async () => {
    await app.click('xpath=//*[(self::button or self::a) and contains(normalize-space(.),"Change Criteria")]', { optional: true, note: 'Back to the criteria (Change Criteria)' });
    await app.sleep(2);
    await choose(app, 'Report Type', /detail/i);
    await analysisOk(app);
    const g = await readAll(app);
    await app.screenshot('TC_CACC_034_detailed');
    for (const p of [a, b]) {
      expect(g.rows.some((r) => r._text.includes(bills[p].no)), `Detailed shows the bill ${bills[p].no} of ${p}`).toBe(true);
    }
    expect(amountOf(totalOf(g.rows)), 'grand totals of Summary and Detailed are equal').toBe(summaryTotal);
  });

  await test.step('10. Look at the Criteria fields', async () => {
    await app.click('xpath=//*[(self::button or self::a) and contains(normalize-space(.),"Change Criteria")]', { optional: true, note: 'Back to the criteria (Change Criteria)' });
    await app.sleep(2);
    await app.assertText('Criteria');
    const crit = (await app.page.evaluate(() => {
      const head = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && /^criteria\s*:?$/i.test(((e as HTMLElement).innerText || '').trim()));
      const box = head?.closest('fieldset, .card, form, div[class*="criteria"]') || head?.parentElement?.parentElement;
      return [...(box?.querySelectorAll('input, select') || [])].map((e) => {
        const el = e as HTMLInputElement;
        const label = (el.labels?.[0]?.innerText || (el.tagName === 'SELECT' ? (e as HTMLSelectElement).selectedOptions[0]?.text : el.value) || el.id || '').trim();
        return { label, disabled: el.disabled };
      });
    })) as { label: string; disabled: boolean }[];
    await app.note(`Criteria fields: ${JSON.stringify(crit)}`);
    expect(crit.length, 'the Criteria fields are found').toBeGreaterThan(0);
    expect(crit.some((c) => /^all$/i.test(c.label) && !c.disabled), "with the predefined template 'All' stays enabled").toBe(true);
    for (const c of crit.filter((x) => !/^all$/i.test(x.label))) {
      expect(c.disabled, `with the predefined template the criterion '${c.label}' is disabled`).toBe(true);
    }
  });

  await os.home(app);
});
