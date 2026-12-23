// TC_CACC_035: Sale Analysis with a predefined template disables other criteria; custom template is saved   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: onedrive Sale_Analysis_v1.1.docx#2.5 ('Save as Template' > 'Template Name' popup),
// Sale_Analysis_v1.0.docx#2.2, MB_Sale_Analysis (customized templates saved in the database).
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_035_<time>) with one credit sale bill of
// 1,000 today (so the report has a row), and a NEW template named QA_Template_<time> (the sheet's QA_Template with the run
// time, so a rerun never meets an older one).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). The chosen columns are the first
// two columns of the Custom Design list that are not on the report yet; the template must bring back exactly those.
// QUESTION: templates are shared by the company and no delete of a saved Sales Analysis template is known; the template
// made here stays in the QA company.
// TODO live: Custom Design window (a list of column check boxes is assumed), 'Save as Template' and its 'Template Name' box.
// Destructive: creates one ledger, one sale bill and one report template in the QA company (kept).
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

/** Column check boxes of the open Custom Design window: caption and ticked. */
async function designColumns(app: App): Promise<{ label: string; on: boolean }[]> {
  return (await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    return [...(m?.querySelectorAll('input[type=checkbox]') || [])].map((e) => {
      const c = e as HTMLInputElement;
      const label = (c.labels?.[0]?.innerText || c.closest('label, li, tr, [role=row], div')?.textContent || '').replace(/\s+/g, ' ').trim();
      return { label, on: c.checked };
    }).filter((x) => x.label);
  })) as { label: string; on: boolean }[];
}
// ---------------------------------------------------------------- end of local helpers

test('Sale Analysis with a predefined template disables other criteria; custom template is saved',
  { tag: ['@TC_CACC_035', '@p3', '@reports', '@sale-analysis'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_035', createsData: true });
  const party = os.freshName('QA_Party_CACC_035');
  const template = os.freshName('QA_Template');
  let chosen: string[] = [];

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    await os.saleBill(app, party, 1000, { create: true });
  });

  await test.step("2-3. Click Report in the left menu ('Combined Report'); click the 'Inventory Report' tab", async () => {
    await combinedReport(app, 'Inventory Report');
  });

  await test.step("4. Click 'Sales Analysis' and generate a report", async () => {
    await reportEntry(app, 'Sales Analysis');
    await app.waitText('Template');
    await choose(app, 'Duration', /this\s*month|current\s*month/i);
    await analysisOk(app);
    expect((await readAll(app)).rows.some((r) => r._text.includes(party)), 'the report shows the own sale').toBe(true);
  });

  await test.step("5. Click 'Custom Design' and pick the columns", async () => {
    const shown = (await readAll(app)).heads;
    await app.click('xpath=//*[(self::button or self::a or self::span) and contains(normalize-space(.),"Custom Design")][not(ancestor::ngb-modal-window)]', { note: 'Custom Design' });
    await app.sleep(3);
    const cols = await designColumns(app);
    await app.note(`Custom Design columns: ${JSON.stringify(cols)}`);
    chosen = cols.filter((c) => !c.on && !hasColumn(shown, c.label)).slice(0, 2).map((c) => c.label);
    expect(chosen.length, 'two columns not on the report yet are offered').toBe(2);
    for (const c of chosen) {
      await app.click(`xpath=((//ngb-modal-window)[last()]//*[normalize-space(.)="${c}"]/ancestor-or-self::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"])[1]`, { insideModal: true, note: `Tick ${c}` });
      await app.sleep(0.5);
    }
    const after = await designColumns(app);
    for (const c of chosen) expect(after.find((x) => x.label === c)?.on, `${c} is ticked`).toBe(true);
  });

  await test.step("6. Click 'Save as Template', type Template Name QA_Template, save", async () => {
    await app.click('xpath=//button[contains(normalize-space(.),"Save as Template")]', { note: 'Save as Template' });
    await app.waitText('Template Name');
    await app.sleep(1);
    await app.fill('xpath=((//ngb-modal-window)[last()]//input[not(@type="checkbox")])[1]', template, { insideModal: true, note: `Template Name ${template}` });
    const toasts = os.watchToasts(app);
    await app.click('xpath=((//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Save") or normalize-space(.)="OK" or normalize-space(.)="Ok"])[1]', { insideModal: true, note: 'Save' });
    await app.sleep(3);
    expect(await toasts(), 'the template is saved (no error)').not.toMatch(/error|failed|already/i);
    await app.press('Escape', { optional: true, ifText: 'Custom Design', note: 'Close Custom Design' });
  });

  await test.step('7. Close and reopen Sales Analysis', async () => {
    await combinedReport(app, 'Inventory Report');
    await reportEntry(app, 'Sales Analysis');
    await app.waitText('Template');
  });

  await test.step('8. Open the Template dropdown and select QA_Template', async () => {
    const offered = await optionsOf(app, 'Template');
    await app.note(`Template options: ${JSON.stringify(offered)}`);
    expect(offered, `${template} is offered in the Template dropdown`).toContain(template);
    await choose(app, 'Template', new RegExp(`^${template}$`));
    await choose(app, 'Duration', /this\s*month|current\s*month/i);
    await analysisOk(app);
    const g = await readAll(app);
    await app.screenshot('TC_CACC_035_template');
    for (const c of chosen) expect(hasColumn(g.heads, c), `selecting the template reproduces the chosen column ${c}`).toBe(true);
  });

  await os.home(app);
});
