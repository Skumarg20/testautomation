// TC_CMAS_155: Master > Party Incentive lists M.R. ledgers to set incentives   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run); its menu search 'Party Incentive' and 'M.R.Master = Yes' are kept.
// Test data the script makes itself: a NEW M.R. ledger QA_MR_155_<time> (the sheet's QA_MR_1; QA baseline M.R.Master is
//   No, so the company has no M.R. of its own), made with Create (F2) of the Party Incentive list. It stays.
// Data notes: company QA Pharma Distribution (the sheet's company). 'M.R.Master' = Yes is set and put back by the fixture.
//   QUESTION: the Party Incentive screen flow is undocumented (sheet: UNVERIFIED); the crawl saw Create open the ledger
//   tabs, so the M.R. is made there - confirm that this is how an M.R. ledger is made.
// Destructive: creates an M.R. ledger in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

// ------------------------------------------------------------------ local steps (no lib file is changed)
const MODAL = 'ngb-modal-window';
/** XPath string literal of a text. */
const xq = (s: string): string => (!s.includes('"') ? `"${s}"` : `'${s}'`);

/** The checks of a step read the page: they must not run on a screen the test never reached. */
function guard(app: App): void {
  if (app.failed) throw new Error('An earlier step failed (see the step log): the checks after it are not run');
}

async function vis(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 4);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

/** Text of the open windows, last first. */
async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator(`${MODAL}:visible`);
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

/** Page clock now: the browser context stamps every toast / alert of the app with it (lib/js.ts __mbToasts). */
const clock = (app: App): Promise<number> => pageNow(app.page);

/** Every message the app showed since `t0` (toasts / alerts) plus the text of the open windows and the visible inline
 *  error texts, as one line (logged). */
async function shown(app: App, t0: number): Promise<string> {
  await app.sleep(1.5);
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= t0).map((t) => String(t.t ?? ''));
  // windows: only the short ones (alerts / confirmations), not a whole form or list window
  const boxes = await app.page.evaluate(() => [...document.querySelectorAll(
    'ngb-modal-window, .modal.show, .swal2-popup, .notifier__notification, .toast, .invalid-feedback, .text-danger, .error-msg, mat-error')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '')
    .filter((t) => t.trim().length > 0 && t.length < 300)).catch(() => [] as string[]);
  const all = toasts.concat(boxes).join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`App messages: ${all.slice(0, 400) || '(none)'}`);
  return all;
}

/** Words of an error the app would show when something broke. */
const BROKE = /\berror\b|exception|something went wrong|failed/i;

/** Side-menu search (as masters/TC_GRBI_295, passed 19-Nov-2026): hover the menu, type `search`, click the entry whose
 *  menu path holds every part of `path` (e.g. ['Branch Master', 'Price List']). */
async function menu(app: App, search: string, path: string[]): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  const cond = path.map((p) => `contains(normalize-space(),${xq(p)})`).join(' and ');
  await app.click(`xpath=(//p[${cond}])[1]`, { insideModal: true, note: `Open Master / ${path.join(' / ')}` });
  await app.sleep(3);
}

/** [col-id, heading] of every grid column (of the top window when `inWindow`); the grid is scrolled right so the
 *  columns drawn only when scrolled to are read too. */
async function columns(app: App, inWindow = false): Promise<string[][]> {
  if (app.failed) return [];
  return app.page.evaluate(async (w) => {
    const root: ParentNode | undefined = w ? [...document.querySelectorAll('ngb-modal-window')].filter((m) => m.getClientRects().length).pop() : document;
    if (!root) return [];
    const seen = new Map<string, string>();
    const grab = () => root.querySelectorAll('.ag-header-cell, .ag-header-group-cell').forEach((h) => {
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const id = h.getAttribute('col-id') || `group:${t}`;
      if (t && (h as HTMLElement).getClientRects().length && !seen.has(id)) seen.set(id, t);
    });
    grab();
    const vps = [...root.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport, .ag-header-viewport')] as HTMLElement[];
    const width = Math.max(0, ...vps.map((v) => v.scrollWidth));
    for (let x = 400; x <= width + 400; x += 400) {
      vps.forEach((v) => { v.scrollLeft = x; v.dispatchEvent(new Event('scroll')); });
      await new Promise((r) => setTimeout(r, 250));
      grab();
    }
    vps.forEach((v) => { v.scrollLeft = 0; v.dispatchEvent(new Event('scroll')); });
    return [...seen.entries()];
  }, inWindow).catch(() => [] as string[][]);
}

/** The column headings only. */
async function headings(app: App, inWindow = false): Promise<string[]> {
  const c = await columns(app, inWindow);
  await app.note(`Grid headings: ${c.map((x) => x[1]).join(' | ') || '(none)'}`);
  return c.map((x) => x[1]);
}

/** col-id of the grid column whose heading matches `re`, else `fallback` (TODO live: the fallbacks come from the code). */
async function colOf(app: App, re: RegExp, fallback: string, inWindow = false): Promise<string> {
  const hit = (await columns(app, inWindow)).find((h) => !h[0].startsWith('group:') && re.test(h[1]));
  return hit ? hit[0] : fallback;
}

/** Text of a grid cell (its editor's value while it is edited). */
async function cellText(app: App, cell: string): Promise<string> {
  if (app.failed) return '';
  const loc = app.page.locator(cell).first();
  const v = await loc.evaluate((c) => {
    const inp = c.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }).catch(() => '');
  await app.note(`Cell ${cell.slice(0, 120)}: ${JSON.stringify(v)}`);
  return v;
}

/** Edit a grid cell: click it (double click when no editor opened), Ctrl+A, the value key by key, Enter. */
async function editCell(app: App, cell: string, value: string | number, note: string): Promise<void> {
  const insideModal = cell.includes('ngb-modal-window');
  await app.click(cell, { note, insideModal });
  await app.sleep(0.8);
  if (!(await vis(app, `${cell}//input`))) {
    await app.dblclick(cell, { note: `${note}: edit`, insideModal });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: `${cell}//input` });
  for (const ch of String(value)) await app.press(ch, { target: `${cell}//input`, note: `${note}: ${value}` });
  await app.press('Enter', { target: `${cell}//input` });
  await app.sleep(1.5);
}

/** Choose the option of select `sel` whose text matches `re` (the screen's option texts differ from the sheet's words). */
async function selectLike(app: App, sel: string, re: RegExp, note: string): Promise<string> {
  const opts = app.failed ? [] : await app.page.locator(sel).first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
  const hit = opts.find((o) => re.test(o)) ?? '';
  if (!app.failed) expect(hit, `${note}: an option matching ${re} (offered: ${opts.join(' | ') || 'none'})`).not.toBe('');
  await app.select(sel, hit, { note: `${note}: ${hit}` });
  return hit;
}

/** Text shown by a select (its chosen option). */
async function selected(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  }).catch(() => '');
}

/** Esc out of the open window / form; 'Are you sure you want to close?' answered Yes. */
async function escClose(app: App, note = 'Esc: close without saving'): Promise<void> {
  await app.press('Escape', { note });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1.5);
}

// ---- Master > Party Incentive (component partyitemIncentiveComponent, route /partymaster/partyitem-incentive; KB
// ledger-and-account-masters.md#4-4: incentive per party or per item for one M.R. ledger; the crawl saw Create open the
// ledger tabs). TODO live: none of it was recorded; the M.R. ledger is made with Create (F2) of this list.
const INC_SEARCH = 'xpath=(//input[not(@id="controlRoomSearchField")][@id="SearchBox" or @id="searchItems" or starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const INC_ROW = (name: string) => `xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(name)}]]`;

async function openIncentive(app: App): Promise<void> {
  await menu(app, 'Party Incentive', ['Party Incentive']);
  await app.waitText('Incentive');
  await app.sleep(2);
}

/** Test data: a NEW M.R. ledger `name` from Create (F2) of the Party Incentive list (Create Ledger form, as
 *  outstandingSteps.createParty fills it: name, Station Others, Mobile, F10 'Record Saved Successfully'). */
async function createMr(app: App, name: string): Promise<void> {
  await openIncentive(app);
  await app.press('F2', { note: 'Create (F2): the ledger form' });
  await app.sleep(3);
  await app.fill('#txtlegername', name, { note: `M.R. ledger ${name}` });
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile No.' });
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await escClose(app, 'Close the cleared ledger form');
  await os.home(app);
}

/** Party Incentive list: search the M.R. `name`, click its row, Enter: its incentive grid is open. */
async function openMr(app: App, name: string): Promise<void> {
  await app.fill(INC_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(INC_ROW(name), { note: `M.R. ${name}` });
  await app.press('Enter', { note: 'Open its incentive grid' });
  await app.sleep(3);
}

/** XPath of the open incentive grid: the top window when one is open, else the page. */
async function incScope(app: App): Promise<string> {
  return (await vis(app, `${MODAL}`)) ? '(//ngb-modal-window)[last()]' : '';
}

// ---------------------------------------------------------------- end of the local steps

test('Master > Party Incentive lists M.R. ledgers to set incentives',
  { tag: ['@TC_CMAS_155', '@p3', '@masters', '@incentive'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_155', createsData: true });
  const mr = os.freshName('QA_MR_155');

  await test.step('1. Open Master > Party Incentive', async () => {
    await app.useCompany('QA Pharma Distribution');
    await app.setSetting('M.R.Master = Yes');   // the sheet's precondition (put back by the fixture)
    await createMr(app, mr);
    await openIncentive(app);
  });

  await test.step('2. Read the list that opens', async () => {
    const rows = await app.page.locator('xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)]').count().catch(() => 0);
    await headings(app);
    await app.fill(INC_SEARCH, mr, { note: `Search ${mr}` });
    await app.sleep(2.5);
    await app.assertVisible(INC_ROW(mr), { note: `the M.R. ${mr} is in the list` });
    guard(app);
    expect(rows, 'A ledger list is shown').toBeGreaterThan(0);
  });

  await test.step('3. Select QA_MR_1', async () => {
    await openMr(app, mr);
  });

  await test.step('4. Read the grid that opens (party / item incentive)', async () => {
    const scope = await incScope(app);
    const h = await headings(app, scope !== '');
    const text = scope ? await windowsText(app) : await app.page.locator('body').innerText().catch(() => '');
    await app.screenshot('TC_CMAS_155');
    guard(app);
    expect(h.length, 'an incentive grid opens (it has columns)').toBeGreaterThan(0);
    expect(h.some((x) => /party|item|ledger/i.test(x)), 'the grid lists parties / items').toBe(true);
    expect(`${text} ${h.join(' ')}`, 'it is the incentive grid').toMatch(/Incentive/i);
  });

  await test.step('5. Press Esc', async () => {
    await escClose(app);
    await os.home(app);
  });
});
