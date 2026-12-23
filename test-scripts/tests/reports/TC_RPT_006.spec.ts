// TC_RPT_006: Trial Balance with opening balance off (Configuration)   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario AR-06. Test data the script makes itself: a NEW party QA_TB_RPT_006_<time> (Sundry Debtors, On Account,
// opening 1500 Dr, as TC_RPT_001); deleted at the end.
// Setting: Trial Balance Configuration 'Show Opening Balance' (company-wide, Control Room profile 250). It is put back to
// the value it had (finally), whatever happens; the sheet's step 9 sets Yes and checks the row again.
// Data notes: company QA GST Billing General (os.COMPANY). Run alone (the setting is company-wide).
// QUESTION: whether the row disappears or shows an empty Debit with the option No was not seen live; both pass.
// Destructive: creates one ledger (deleted at the end) and changes a report option (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ors from '../../lib/outstandingReportSteps';
import { dmy, parseDay, today } from '../../lib/render';

// ---------------------------------------------------------------- local helpers (no lib helper covers these report screens)
const MODAL = 'ngb-modal-window';
/** Stop the spec's own page reads once an app step has failed (the runner keeps the first failure). */
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
/** '1,500.000 Cr' -> -1500, '1,500.000 Dr' -> 1500, '' -> 0 */
const signed = (s: string) => os.num(s) * (/cr/i.test(s) ? -1 : 1);
const cents = (n: number) => Math.round(n * 100) / 100;
/** 31-03 of the current financial year (dd-mm-yyyy). */
const fyEnd = () => `31-03-${Number(ors.fyStart().slice(-4)) + 1}`;
/** Is the cell's date the day `d`? ('16-12-2026', '16/12/2026', '2026-12-16', '16-Dec-2026') */
const sameDay = (cell: string, d: Date) => { const p = parseDay(cell.trim().replace(/\//g, '-')); return !!p && dmy(p) === dmy(d); };
/** A date typed / shown as dd-mm-yyyy, in any separator, as a regex source. */
const dateRe = (ddmmyyyy: string) => ddmmyyyy.split('-').join('[-/.]');

type Row = Record<string, string>;
/**
 * Every row of the page's report grids (not of a window), each grid scrolled top to bottom so no row is missed. The pinned
 * name column and the amount columns of one row (same grid, same row-index) are merged; pinned (total) rows are kept
 * apart and come last. Keys are the col-ids; '__text' = all cells joined.
 */
async function gridRows(app: App): Promise<Row[]> {
  halt(app);
  const raw = (await app.page.evaluate(async () => {
    const out: Record<string, Record<string, string>> = {};
    const order: Record<string, number> = {};
    const roots = [...document.querySelectorAll('.ag-root')].filter((r) => !r.closest('ngb-modal-window'));
    const grab = () => roots.forEach((root, gi) => root.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const pin = r.closest('.ag-floating-bottom, .ag-floating-top') ? 1 : 0;
      const idx = Number(r.getAttribute('row-index'));
      const k = `${gi}:${pin}:${idx}`;
      out[k] = out[k] || {};
      order[k] = gi * 1e7 + pin * 1e6 + idx;
      r.querySelectorAll('[col-id]').forEach((c) => {
        const t = ((c as HTMLElement).innerText || '').trim();
        if (t) out[k][c.getAttribute('col-id')!] = t;
      });
    }));
    grab();
    for (const root of roots) {
      const v = root.querySelector('.ag-body-viewport') as HTMLElement | null;
      if (!v) continue;
      for (let y = 0; y <= v.scrollHeight; y += 250) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
      v.scrollTop = 0;
    }
    return Object.keys(out).filter((k) => Object.keys(out[k]).length).sort((a, b) => order[a] - order[b]).map((k) => out[k]);
  })) as Row[];
  return raw.map((r) => ({ ...r, __text: Object.values(r).join(' | ') }));
}

/** Header texts of the page's grids (not of a window). */
async function headers(app: App): Promise<string[]> {
  halt(app);
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')].filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

/** The row one of whose cells is exactly `name`. */
const byName = (rows: Row[], name: string) => rows.find((r) => Object.entries(r).some(([k, v]) => k !== '__text' && v.trim() === name));

/** The whole text of the page (report heading, date range). */
const pageText = async (app: App) => ((await app.page.locator('body').innerText().catch(() => '')) || '').replace(/\s+/g, ' ');

// ---------------------------------------------------------------- Master > Opening Balance > Ledger
// Seen live 08-Oct-2026 (backend/knowledge/e2e_specs/opening-balance-entry.md): /partymaster/opening-ledger, heading
// 'Opening Balance', search #SearchBox, columns Ledger Name / Station / ₹ Balance / Action, 'Create/F2' -> 'Create Party'
// (#txtlegername, #drpAccountGroup, #ddlstation, #txtMobile, #ddlBalancingMethod, #txtOpeningBalance, #ddlIsDebitCredit),
// 'F10 Save' -> 'Record saved successfully.', row 'Delete' -> 'Confirmation' Yes. The typeahead pick is the one of
// os.createParty (seen live 11-Dec-2026).
async function openingList(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/partymaster/opening-ledger');
  await app.waitText('Opening Balance');
  await app.sleep(3);
}

type OpeningForm = { name: string; group?: [string, string]; amount: number; side?: 'Dr' | 'Cr'; onAccount?: boolean };

/** In the open 'Create Party' form: name, group (typed, label; default Sundry Debtors), station, mobile, method, opening. */
async function openingFill(app: App, o: OpeningForm): Promise<void> {
  const page = app.page;
  await app.fill('#txtlegername', o.name, { note: `Ledger name ${o.name}` });
  if (o.group) {
    await app.click('#drpAccountGroup');
    await app.press('Control+a', { target: '#drpAccountGroup' });
    await app.fill('#drpAccountGroup', o.group[0], { note: `Account Group ${o.group[1]}` });
    await app.sleep(2);
    await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${o.group[1]}"]`, { note: o.group[1] });
    await app.sleep(1.5);
    await app.assertValue('#drpAccountGroup', o.group[1]);
  } else {
    await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  }
  if (await page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(2);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  // a fresh mobile number each run (the sheet's 9876543210 would be refused as a duplicate on a second run)
  if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile' });
  if (o.onAccount) await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
  await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
  await app.press('Control+a', { target: '#txtOpeningBalance' });
  await app.fill('#txtOpeningBalance', String(o.amount), { note: `Opening Balance ${o.amount}` });
  if (o.side) await app.select('#ddlIsDebitCredit', o.side, { note: `Dr/Cr ${o.side}` });
}

/** 'F10 Save' of the open form; returns the toasts (waits up to 8 s for the first one). */
async function openingSave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: "'F10 Save'" });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  const said = await toasts();
  await app.note(`Save: ${said || '(no toast)'}`);
  return said;
}

/** Opening Balance > Ledger > Create/F2 > the form > F10 Save; returns the toasts. */
async function openingCreate(app: App, o: OpeningForm): Promise<string> {
  await openingList(app);
  await app.press('F2', { note: "'Create/F2'" });
  await app.waitText('Create Party');
  await app.sleep(2);
  await openingFill(app, o);
  const said = await openingSave(app);
  await os.home(app);
  return said;
}

/** The '₹ Balance' cell of `name` in the open Opening Balance list (searched first). */
async function openingBalanceOf(app: App, name: string): Promise<string> {
  await app.fill('input#SearchBox >> visible=true', name, { note: `Search ${name}` });
  await app.sleep(3);
  halt(app);
  const v = await app.page.evaluate((n) => {
    const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => /balance/i.test((x as HTMLElement).innerText || ''));
    const id = h?.getAttribute('col-id');
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => !r.closest('.ag-header')
      && [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n));
    const idx = row?.getAttribute('row-index');
    const cell = id && idx !== undefined ? [...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${id}"]`)].pop() as HTMLElement | undefined : undefined;
    return cell ? cell.innerText.trim() : '';
  }, name);
  await app.note(`Opening Balance list: ${name} '${v}'`);
  return v;
}

/** Clean-up: Opening Balance > Ledger, the ledger's 'Delete' button, Confirmation Yes (a ledger in use may be refused). */
async function openingDelete(app: App, name: string): Promise<void> {
  await openingList(app);
  await app.fill('input#SearchBox >> visible=true', name, { optional: true, note: `Search ${name}` });
  await app.sleep(3);
  const row = `//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;
  await app.click(`xpath=(${row}//div[@col-id][normalize-space()="${name}"])[1]`, { optional: true, note: `Row ${name}` });
  await app.click(`xpath=(${row}//button[starts-with(@id,"Griddeletetbtn") or normalize-space()="Delete" or @title="Delete"])[1]`, { optional: true, note: `Delete ${name}` });
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Confirmation: Yes' });
  await app.sleep(3);
  await os.home(app);
}

// ---------------------------------------------------------------- Trial Balance
// Seen live 08-Oct-2026 (backend/knowledge/e2e_specs/accounting-reports.md): /report/trialbalance/tb-group (the report the
// Combined Report > Accounts Report > Trial Balance entry opens), h1 'Trial Balance', '+ Expand All' / '- Collapse All'
// (the state is remembered), columns 'Account Group', '₹ Debit', '₹ Credit' (col-ids Debit / Credit), a 'Grand Total' row.
const EXPAND_BTN = 'xpath=(//button[contains(normalize-space(),"Expand All") or contains(normalize-space(),"Collapse All")])[1]';

async function trialBalance(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/report/trialbalance/tb-group');
  await app.waitText('Trial Balance');
  await app.sleep(4);
}

const expandLabel = async (app: App) => ((await app.page.locator(EXPAND_BTN).innerText().catch(() => '')) || '').trim();

/** Expanded (ledgers under their groups) or collapsed (groups only). */
async function setExpanded(app: App, on: boolean): Promise<void> {
  const t = await expandLabel(app);
  if (on && /Expand All/i.test(t)) await app.click('xpath=(//button[contains(normalize-space(),"Expand All")])[1]', { note: "'+ Expand All'" });
  if (!on && /Collapse All/i.test(t)) await app.click('xpath=(//button[contains(normalize-space(),"Collapse All")])[1]', { note: "'- Collapse All'" });
  await app.sleep(3);
  halt(app);
  expect(await expandLabel(app), on ? 'the report is expanded (button reads Collapse All)' : 'the report is collapsed (button reads Expand All)')
    .toMatch(on ? /Collapse All/i : /Expand All/i);
}

/** Debit / Credit of the row named `name` (found = false: no such row; amounts 0). */
function tbRow(rows: Row[], name: string): { found: boolean; debit: number; credit: number; debitText: string; creditText: string; net: number } {
  const r = byName(rows, name);
  const debitText = r?.Debit ?? '';
  const creditText = r?.Credit ?? '';
  return { found: !!r, debit: os.num(debitText), credit: os.num(creditText), debitText, creditText, net: cents(os.num(debitText) - os.num(creditText)) };
}

// ---------------------------------------------------------------- report Configuration window
// TODO live: the Configuration window of the report is not recorded (KB careportal:296771 / 309529: 'Configuration' >
// option > Esc saves). A native select or a check box after the option's label is assumed.
async function openConfig(app: App): Promise<void> {
  await app.click('xpath=(//*[self::button or self::a][contains(normalize-space(),"Configuration")][not(ancestor::ngb-modal-window)])[1]', { note: "'Configuration'" });
  await app.sleep(2.5);
  halt(app);
  expect(await app.page.locator(`${MODAL}:visible`).count(), 'the Configuration window is open').toBeGreaterThan(0);
}

type CfgField = { sel: string; kind: string; value: string; options: string[] };
/** The control after the label `label` in the open Configuration window: a selector, its kind, the value shown, options. */
async function configField(app: App, label: string): Promise<CfgField> {
  const got = await app.page.evaluate((lab) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return null;
    const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
    const leaf = [...m.querySelectorAll('*')].find((e) => norm((e as HTMLElement).innerText || '') === norm(lab)
      || (e.children.length === 0 && norm(e.textContent || '').startsWith(norm(lab))));
    if (!leaf) return null;
    const ctl = [...m.querySelectorAll('select, input[type=checkbox]')]
      .find((c) => (leaf.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 || leaf.contains(c)) as HTMLElement | undefined;
    if (!ctl) return null;
    ctl.setAttribute('data-qa-cfg', lab);
    if (ctl.tagName === 'SELECT') {
      const s = ctl as HTMLSelectElement;
      return { kind: 'select', value: (s.selectedOptions[0]?.text || '').trim(), options: [...s.options].map((o) => o.text.trim()) };
    }
    return { kind: 'checkbox', value: (ctl as HTMLInputElement).checked ? 'Yes' : 'No', options: ['Yes', 'No'] };
  }, label);
  if (!got) throw new Error(`The Configuration window has no control for '${label}'`);
  await app.note(`Configuration '${label}': ${got.kind} '${got.value}' of ${JSON.stringify(got.options)}`);
  return { sel: `[data-qa-cfg="${label}"]`, ...got };
}

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exactly = (s: string) => new RegExp('^' + escRe(s) + '$', 'i');

/** Set the option `label` to the choice matching `want` (a check box: Yes = ticked). Returns the choice made. */
async function configSet(app: App, label: string, want: RegExp): Promise<string> {
  const f = await configField(app, label);
  if (f.kind === 'select') {
    const opt = f.options.find((o) => want.test(o));
    if (!opt) throw new Error(`'${label}' has no option ${want}: ${JSON.stringify(f.options)}`);
    await app.select(f.sel, opt, { insideModal: true, note: `${label} = ${opt}` });
    return opt;
  }
  const on = want.test('Yes');
  if ((f.value === 'Yes') !== on) await app.click(f.sel, { insideModal: true, note: `${label} = ${on ? 'Yes' : 'No'}` });
  return on ? 'Yes' : 'No';
}

/** Esc saves the change and closes the window (KB careportal:296771); a 'save?' question is answered Yes. */
async function closeConfig(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: save the change and close the window' });
  await app.sleep(2);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Save the change? Yes' });
  await app.sleep(3);
}

test("Trial Balance with opening balance off (Configuration)",
  { tag: ['@TC_RPT_006', '@p2', '@reports', '@trial-balance'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_006', createsData: true });
  const party = os.freshName('QA_TB_RPT_006');
  const OPT = 'Show Opening Balance';
  let orig = '';
  let changed = false;
  try {
    await app.useCompany(os.COMPANY);
    expect(await openingCreate(app, { name: party, amount: 1500, side: 'Dr', onAccount: true }), 'precondition: party saved').toMatch(/Record saved successfully/i);

    await test.step("1. Open Report (Combined Report window) > 'Accounts Report' tab > 'Trial Balance'", async () => {
      await trialBalance(app);
    });

    await test.step("2. Wait for the heading 'Trial Balance' and the grid columns 'Account Group', '₹ Debit', '₹ Credit'", async () => {
      const h = await headers(app);
      expect(h.some((x) => /^Account Group$/i.test(x)) && h.some((x) => /Debit/i.test(x)) && h.some((x) => /Credit/i.test(x)),
        "columns 'Account Group', '₹ Debit', '₹ Credit'").toBe(true);
    });

    await test.step("3. Click '+ Expand All' and note QA-TB-<ddmm> shows Debit 1500.00", async () => {
      await setExpanded(app, true);
      expect(tbRow(await gridRows(app), party).debit, `${party} shows Debit 1500.00`).toBe(1500);
    });

    await test.step("4. Click the 'Configuration' button (Trial Balance Configuration window)", async () => {
      await openConfig(app);
      orig = (await configField(app, OPT)).value;
    });

    await test.step("5. Set 'Show Opening Balance' = No", async () => {
      changed = true;
      expect(await configSet(app, OPT, /^no$/i), `'${OPT}' = No`).toMatch(/^no$/i);
    });

    await test.step("6. Press Esc to save the change and close the window", async () => {
      await closeConfig(app);
    });

    await test.step("7. Reload the Trial Balance and Expand All again", async () => {
      await trialBalance(app);
      await setExpanded(app, true);
    });

    await test.step("8. Look for the QA-TB-<ddmm> row", async () => {
      const rows = await gridRows(app);
      await app.screenshot('TC_RPT_006_no_opening');
      const r = tbRow(rows, party);
      expect(!r.found || r.debitText === '', 'the 1500.00 Dr opening is not shown (row missing or Debit empty)').toBe(true);
      const gt = tbRow(rows, 'Grand Total');
      expect(gt.found, 'Grand Total row').toBe(true);
      expect(cents(gt.debit), 'grand totals still agree').toBe(cents(gt.credit));
    });

    await test.step("9. Restore: Configuration > 'Show Opening Balance' = Yes > Esc; reload and check 1500.00 Dr is back", async () => {
      await openConfig(app);
      await configSet(app, OPT, /^yes$/i);
      await closeConfig(app);
      changed = false;
      await trialBalance(app);
      await setExpanded(app, true);
      expect(tbRow(await gridRows(app), party).debit, 'after restoring Yes the row shows Debit 1500.00 again').toBe(1500);
    });
  } finally {
    await app.cleanup(async () => {
      if (changed || (orig && !/^yes$/i.test(orig))) {
        // put the option back to the value it had before the test
        await trialBalance(app);
        await openConfig(app);
        await configSet(app, OPT, exactly(orig || 'Yes'));
        await closeConfig(app);
      }
      await openingDelete(app, party);
    });
  }
  await os.home(app);
});
