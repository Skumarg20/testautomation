// TC_CACC_036: Sales Analysis Monthly / Quarterly / Daily / Weekly buttons regroup the report   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:303027, careportal:308388.
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_036_<time>) with three credit sale bills in
// different weeks and months: 300 today, 200 dated today-8 and 100 dated in the previous month (today - (day of month + 5)).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). Sale BackDate Billing = Yes for
// the back-dated bills (put back after the test). Criteria: Duration = this year (covers the three bills), Template =
// Party-wise; the grand total is company-wide and compared between the views (read at run time); the own bills are in
// the months / dates asserted (previous month and this month, today).
// QUESTION: in April the previous month is in the previous financial year; the bill of 100 cannot be made then.
// TODO live: the criteria captions and option texts, the Monthly / Quarterly / Daily / Weekly buttons, how a view shows its
// groups (month names, quarters, dates, weeks are looked for in the headers and rows).
// Destructive: creates one ledger and three sale bills in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';
import { MONTHS, today } from '../../lib/render';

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

/** Click a view button (Monthly / Quarterly / Daily / Weekly) and read the report. */
async function view(app: App, name: string): Promise<{ heads: string[]; rows: Row[] }> {
  await app.click(`xpath=//*[(self::button or self::a or self::label or self::span) and normalize-space(.)="${name}"][not(ancestor::nav)]`, { note: name });
  await app.sleep(5);
  const g = await readAll(app);
  await app.screenshot(`TC_CACC_036_${name}`);
  await app.note(`${name}: columns ${JSON.stringify(g.heads)}; ${g.rows.length} rows`);
  return g;
}

// ---------------------------------------------------------------- end of local helpers

test('Sales Analysis Monthly / Quarterly / Daily / Weekly buttons regroup the report',
  { tag: ['@TC_CACC_036', '@p3', '@reports', '@sale-analysis'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_036', createsData: true });
  const party = os.freshName('QA_Party_CACC_036');
  const back = today().getDate() + 5;
  const OWN = 300 + 200 + 100;
  let total = 0;

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Sale BackDate Billing = Yes');
    await rs.saleBillOn(app, party, 100, back, { create: true });
    await rs.saleBillOn(app, party, 200, 8);
    await os.saleBill(app, party, 300);
  });

  await test.step("2-3. Click Report in the left menu ('Combined Report'); click the 'Inventory Report' tab", async () => {
    await combinedReport(app, 'Inventory Report');
  });

  await test.step("4. Click 'Sales Analysis', set the criteria, click OK (or F10)", async () => {
    await reportEntry(app, 'Sales Analysis');
    await app.waitText('Template');
    await choose(app, 'Duration', /this\s*year|current\s*year|financial\s*year/i);
    await choose(app, 'Template', /party/i);
    await analysisOk(app);
  });

  await test.step('5. Note the grand total', async () => {
    const g = await readAll(app);
    total = amountOf(totalOf(g.rows));
    await app.note(`Grand total: ${total}`);
    expect(total, 'the grand total includes the own bills').toBeGreaterThanOrEqual(OWN);
    expect(g.rows.some((r) => r._text.includes(party)), 'the own party is listed').toBe(true);
  });

  const check = (name: string, g: { heads: string[]; rows: Row[] }, groups: RegExp) => {
    const all = `${g.heads.join(' | ')}\n${g.rows.map((r) => r._text).join('\n')}`;
    expect(all, `${name}: the rows are regrouped (${groups})`).toMatch(groups);
    expect(amountOf(totalOf(g.rows)), `${name}: the grand total is the same (${total})`).toBe(total);
    expect(g.rows.some((r) => r._text.includes(party)), `${name}: the own party is still listed`).toBe(true);
  };

  await test.step('6. Click Monthly', async () => {
    const g = await view(app, 'Monthly');
    check('Monthly', g, new RegExp(MONTHS[today().getMonth()], 'i'));
    const all = `${g.heads.join(' ')} ${g.rows.map((r) => r._text).join(' ')}`;
    expect(all, `Monthly shows ${MONTHS[today(-back).getMonth()]} (the bill of 100)`).toMatch(new RegExp(MONTHS[today(-back).getMonth()], 'i'));
    expect(all, `Monthly shows ${MONTHS[today().getMonth()]} (the bills of 300 / 200)`).toMatch(new RegExp(MONTHS[today().getMonth()], 'i'));
  });

  await test.step('7. Click Quarterly', async () => {
    check('Quarterly', await view(app, 'Quarterly'), /\bQ[1-4]\b|quarter/i);
  });

  await test.step('8. Click Daily', async () => {
    const g = await view(app, 'Daily');
    check('Daily', g, /\b\d{2}[-/]\d{2}[-/]\d{4}\b/);
    const all = `${g.heads.join(' ')} ${g.rows.map((r) => r._text).join(' ')}`;
    expect(all, `Daily shows today ${os.todayDash()}`).toContain(os.todayDash());
  });

  await test.step('9. Click Weekly', async () => {
    check('Weekly', await view(app, 'Weekly'), /week/i);
  });

  await os.home(app);
});
