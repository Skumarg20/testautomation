// TC_CMAS_141: Party wise Special Rate opens with the Create Ledger tabs in the crawl   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run); its menu search 'Special Rate' and F2 are kept.
// Test data: none (read only: the forms are closed unsaved). The party is the first one of the list (sheet: "a party").
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: "QA Billing General (any trade works)").
//   QUESTION: Create opening the ledger form is not documented (sheet ref UNVERIFIED, "may be unintended"). The sheet
//   asks to record which form opens and names the crawl's tabs, so those tabs are asserted.
// Destructive: no.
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

// ---- Master > Rate Master > Party Wise Special Rate: the party list; Enter on a party opens the modal 'Party Wise
// Special Rate' with the item grid, rows saved one by one (backend/knowledge/accounts.yaml LedgerSpecialRateComponent;
// menu path as the old TC_CMAS_141 script). TODO live: the window's search box and rate column were never recorded.
const SR_LIST_SEARCH = 'xpath=(//input[not(@id="controlRoomSearchField")][@id="SearchBox" or @id="searchItems" or starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const SR_WINDOW = 'xpath=//ngb-modal-window[contains(.,"Party Wise Special Rate")]';

async function openSpecialRate(app: App): Promise<void> {
  await menu(app, 'Special Rate', ['Rate Master', 'Party Wise Special Rate']);
  await app.waitText('Party Wise Special Rate');
  await app.sleep(2);
}

/** In the party list: search `party`, click its row, Enter: the special-rate window of the party is open. */
async function specialRateOf(app: App, party: string): Promise<void> {
  await app.fill(SR_LIST_SEARCH, party, { note: `Search ${party}` });
  await app.sleep(2.5);
  await app.click(`xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(party)}]]`, { note: `Party ${party}` });
  await app.press('Enter', { note: 'Open the special-rate window' });
  await app.sleep(3);
  await app.assertVisible(SR_WINDOW, { note: `The 'Party Wise Special Rate' window of ${party} is open` });
}

/** The special Rate cell of `item` in the open special-rate window (the item searched first). */
async function rateCell(app: App, item: string): Promise<string> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")]', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2.5);
  const col = await colOf(app, /^(Special\s*)?Rate$/i, 'rate', true);
  return `xpath=(//ngb-modal-window//div[@role="row"][.//div[normalize-space()=${xq(item)}]]//div[@col-id="${col}"])[last()]`;
}

// ---------------------------------------------------------------- end of the local steps

test('Party wise Special Rate opens with the Create Ledger tabs in the crawl',
  { tag: ['@TC_CMAS_141', '@p3', '@masters', '@special-rate'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_141', createsData: false });
  const TABS = ['Licence Info', 'Contact Info', 'Bank Details', 'Loyalty Details', 'Others'];
  let t0 = 0;

  await test.step('1. Open Master > Rate Master > Party Wise Special Rate', async () => {
    await app.useCompany(os.COMPANY);
    await openSpecialRate(app);
  });

  await test.step('2. Click Create', async () => {
    t0 = await clock(app);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
  });

  await test.step('3. Read the title and tabs of the form that opens', async () => {
    const title = ((await windowsText(app)) || '').split('\n').map((x) => x.trim()).find(Boolean) || '';
    await app.note(`Create opened: ${JSON.stringify(title)}`);
    await app.screenshot('TC_CMAS_141_create');
    for (const tab of TABS) await app.assertText(tab, { note: `Tab ${tab} (seen in the crawl)` });
    const said = await shown(app, t0);
    guard(app);
    expect(said, 'No error message').not.toMatch(BROKE);
  });

  await test.step('4. Press Esc', async () => {
    await escClose(app);
  });

  await test.step('5. Select a party in the list instead and read what opens', async () => {
    t0 = await clock(app);
    const first = 'xpath=(//div[@role="row"][@row-index="0"][not(ancestor::ngb-modal-window)]//div[@role="gridcell"])[1]';
    const party = await cellText(app, first);
    await app.click(first, { note: `First party of the list (${party})` });
    await app.press('Enter', { note: 'Open the party' });
    await app.sleep(3);
    await app.assertVisible(SR_WINDOW, { note: "the special-rate window titled 'Party Wise Special Rate'" });
    await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Party Wise Special Rate")]//div[contains(@class,"ag-header-cell")]', { note: 'its item grid' });
    await app.screenshot('TC_CMAS_141');
    const said = await shown(app, t0);
    guard(app);
    expect(party, 'a party was selected').not.toBe('');
    expect(said, 'No error message').not.toMatch(BROKE);
    await escClose(app);
    await os.home(app);
  });
});
