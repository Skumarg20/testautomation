// TC_CACC_021: Enter on a ledger in Trial Balance shows its opening and month-wise debit / credit   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:296751; backend/knowledge/gst_reports.yaml Trial Balance ('Enter on a ledger
// -> opening and month-wise Dr/Cr').
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_021_<time>, in place of the shared
// QA_Party_Debtor; no opening balance) with two credit sale bills: 1,000 dated in the previous month (today - (day of month
// + 5)) and 500 dated today. So: opening 0, previous month Debit 1,000, this month Debit 500, closing 1,500 Dr.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). 0% item QA_Item_Exempt at 50
// (lib/outstandingSteps). Sale BackDate Billing = Yes for the back-dated bill (put back after the test, as FE_OS_044).
// QUESTION: in April the previous month is in the previous financial year; the back-dated bill cannot be made then.
// TODO live: the month-wise view's captions (a month name per row, an Opening row, Debit / Credit / closing columns).
// Destructive: creates one ledger and two sale bills in the QA company (kept).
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
// ---------------------------------------------------------------- end of local helpers

test('Enter on a ledger in Trial Balance shows its opening and month-wise debit / credit',
  { tag: ['@TC_CACC_021', '@p2', '@reports', '@trial-balance'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_021', createsData: true });
  const party = os.freshName('QA_Party_CACC_021');
  const PREV = 1000;
  const NOW = 500;
  const back = today().getDate() + 5;                    // a day of the previous month
  const prevMonth = MONTHS[today(-back).getMonth()];
  const thisMonth = MONTHS[today().getMonth()];
  let tb = { debit: 0, credit: 0, shown: false };

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Sale BackDate Billing = Yes');
    await rs.saleBillOn(app, party, PREV, back, { create: true });
    await os.saleBill(app, party, NOW);
  });

  await test.step("2. Click Report in the left menu: the 'Combined Report' window opens", async () => {
    await combinedReport(app);
  });

  await test.step("3. Stay on the 'Accounts Report' tab", async () => {
    await app.assertText('Accounts Report');
  });

  await test.step("4. Click 'Trial Balance'", async () => {
    await reportEntry(app, 'Trial Balance');
    await app.waitText('Trial Balance');
    await app.sleep(3);
  });

  await test.step("5. Find 'Sundry Debtors' and press Enter on it (or click 'Expand All')", async () => {
    await expandAll(app);
    tb = await tbRow(app, party);
    expect(tb.shown, `${party} is listed under Sundry Debtors`).toBe(true);
    expect(tb.debit, `its Trial Balance figure is Debit ${PREV + NOW}`).toBe(PREV + NOW);
    expect(tb.credit, 'and nothing on the Credit side').toBe(0);
  });

  await test.step('6. Press Enter on QA_Party_Debtor', async () => {
    expect(await scrollToRow(app, party), `${party} row is drawn`).toBe(true);
    await app.click(`${TB_ROW(party)}//div[@role="gridcell"][normalize-space()="${party}"]`, { note: party });
    await app.press('Enter', { note: `Enter on ${party}` });
    await app.sleep(5);
    await app.waitText(party, { note: "the party's month-wise view" });
  });

  let rows: Row[] = [];
  await test.step('7. Read the opening row and the month-wise rows', async () => {
    const g = await readAll(app);
    rows = g.rows;
    await app.screenshot('TC_CACC_021_monthwise');
    await app.note(`Month-wise view: ${JSON.stringify(g.heads)} ${JSON.stringify(rows.map((r) => r._text))}`);
    const opening = rows.find((r) => /opening/i.test(r._text));
    expect(opening, 'the opening row is shown').toBeTruthy();
    expect(os.num(cell(opening, /debit/i)) + os.num(cell(opening, /credit/i)), 'opening balance 0 (the party has no opening)').toBe(0);
    const month = (m: string) => rows.find((r) => new RegExp(`\\b${m}`, 'i').test(r._text) && !/opening|total|closing/i.test(r._text));
    expect(os.num(cell(month(prevMonth), /debit/i)), `${prevMonth}: Debit ${PREV}`).toBe(PREV);
    expect(os.num(cell(month(prevMonth), /credit/i)), `${prevMonth}: Credit 0`).toBe(0);
    expect(os.num(cell(month(thisMonth), /debit/i)), `${thisMonth}: Debit ${NOW}`).toBe(NOW);
    expect(os.num(cell(month(thisMonth), /credit/i)), `${thisMonth}: Credit 0`).toBe(0);
  });

  await test.step("8. Compare the closing with the party's figure in the Trial Balance", async () => {
    // the closing: the last month row's running balance, or a Closing / Total row
    const close = rows.find((r) => /closing/i.test(r._text)) || [...rows].reverse().find((r) => cell(r, /balance|closing/i));
    const txt = cell(close, /balance|closing/i) || cell(close, /debit/i);
    await app.note(`Closing of ${party}: '${txt}'`);
    expect(signed(txt), `closing ${PREV + NOW} Dr = the party's Trial Balance figure`).toBe(tb.debit - tb.credit);
  });

  await os.home(app);
});
