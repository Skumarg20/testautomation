// TC_CACC_022: Trial Balance Configuration 'Show Opening Balance' = Yes adds the opening balance   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:296771 (Configuration > 'Show Opening Balance' Yes / No, Esc saves).
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_022_<time>, in place of the shared
// QA_Party_Debtor) with an opening balance of 1,500 Dr (one opening bill OB-022 of 1,500) and no vouchers, so its only
// Trial Balance figure is the opening.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). The opening is entered as
// rs.newLedger({ opening }) does (TODO live there). The Configuration is company-wide: the value found before the test is
// put back at the end (app.cleanup), pass or fail.
// TODO live: the Configuration window of the Trial Balance and its 'Show Opening Balance' box (a select after the caption
// is assumed), and whether Esc asks to save.
// Destructive: creates one ledger in the QA company and changes (then restores) a report setting.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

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

const SHOW_OB = 'xpath=(//*[normalize-space(text())="Show Opening Balance"]/following::select[1])[1]';

/** Trial Balance > Configuration: read 'Show Opening Balance', set it to `value` when given, Esc (saves). Returns the
 *  value shown when the window opened. */
async function showOpening(app: App, value?: 'Yes' | 'No'): Promise<string> {
  await app.click('xpath=//*[(self::button or self::a or self::span) and contains(normalize-space(.),"Configuration")][not(ancestor::ngb-modal-window)]', { note: 'Configuration' });
  await app.waitText('Show Opening Balance');
  await app.sleep(1);
  const now = String(await app.page.locator(SHOW_OB).evaluate((s) => (s as HTMLSelectElement).selectedOptions[0]?.text?.trim() || '').catch(() => ''));
  await app.note(`Show Opening Balance was '${now}'`);
  if (value && now !== value) await app.select(SHOW_OB, value, { insideModal: true, note: `Show Opening Balance = ${value}` });
  if (value) await app.assertValue(SHOW_OB, value);
  await app.press('Escape', { note: 'Esc (saves the configuration)' });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'save', note: 'Save the configuration: Yes' });
  await app.sleep(3);
  return now;
}
// ---------------------------------------------------------------- end of local helpers

test("Trial Balance Configuration 'Show Opening Balance' = Yes adds the opening balance",
  { tag: ['@TC_CACC_022', '@p2', '@reports', '@trial-balance'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_022', createsData: true });
  const party = os.freshName('QA_Party_CACC_022');
  const OPENING = 1500;
  let original = '';

  try {
    await test.step('1. Log in and open the company named above', async () => {
      await app.useCompany(os.COMPANY);
      await rs.newLedger(app, party, { opening: { amount: OPENING, bills: [{ no: 'OB-022', amount: OPENING }] } });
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

    await test.step("5-6. Click 'Configuration'; set 'Show Opening Balance' = No and press Esc", async () => {
      original = await showOpening(app, 'No');
      expect(original, 'the setting showed Yes or No').toMatch(/^(Yes|No)$/);
    });

    await test.step("7. Click 'Expand All' and look at QA_Party_Debtor", async () => {
      await expandAll(app);
      const r = await tbRow(app, party);
      await app.screenshot('TC_CACC_022_no');
      expect(r.debit - r.credit, "with No the party's opening is not included").toBe(0);
      const gt = await tbGrandTotal(app);
      expect(gt.debit, 'No: Grand Total Debit = Credit').toBe(gt.credit);
    });

    await test.step("8. Click 'Configuration', set 'Show Opening Balance' = Yes, press Esc", async () => {
      await showOpening(app, 'Yes');
    });

    await test.step("9. Click 'Expand All' and look at QA_Party_Debtor again", async () => {
      await expandAll(app);
      const r = await tbRow(app, party);
      await app.screenshot('TC_CACC_022_yes');
      expect(r.shown, 'with Yes the party is listed').toBe(true);
      expect(r.debit, `with Yes the opening balance gets displayed: ${OPENING} Dr`).toBe(OPENING);
      expect(r.credit, 'nothing on the Credit side').toBe(0);
      const gt = await tbGrandTotal(app);
      expect(gt.debit, 'Yes: Grand Total Debit = Credit').toBe(gt.credit);
    });
  } finally {
    // the configuration is company-wide: put back the value found before the test
    await app.cleanup(async () => {
      if (!/^(Yes|No)$/.test(original)) return;
      await combinedReport(app);
      await reportEntry(app, 'Trial Balance');
      await app.waitText('Trial Balance');
      await showOpening(app, original as 'Yes' | 'No');
      await os.home(app);
    });
  }
});
