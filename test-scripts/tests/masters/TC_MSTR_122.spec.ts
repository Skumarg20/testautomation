// TC_MSTR_122: Save a route with an empty name   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none is made (an empty route must not be saved); the row count of the Route List is read before and after.
// Screens (backend/knowledge/e2e_specs/route-station-area-masters.md, seen live 09-Oct-2026, app 4.3.598.b): Route List by /route
// (no menu entry while Route Master = No), #txtRouteName; Area List (Master > Other Master > Area) #autoCompleteRoute #txtAreaName;
// Station list (Master > Other Master > Station) #SearchBox, #txtStaionName (sic); F2 create, F10 Save / Update, Esc asks
// "Are you sure you want to close?"; Delete asks "Are you sure you want to delete the selected Record?" (#btnYes).
// Toast colour = the notifier class (--success green, --error red), as seen live on the Unit / HSN masters.
// Row count = the grid's aria-rowcount (else the drawn rows).
// Destructive: only if the app wrongly saves a blank route (then the run fails and the blank row is left to look at).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

type Toast = { text: string; kind: string };

const CO = 'QA Garment';   // the sheet's company (QA company; "any QA company works")

/** The list's own Search box (#SearchBox / "Search here.."), never the menu or Control Room search. */
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)]';

const DIALOG = (title: string) => `xpath=//ngb-modal-window[.//*[normalize-space(text())="${title}"]]`;

async function dashboard(app: App): Promise<void> {
  await app.press('Alt+h', { note: 'Dashboard (Alt+H)' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Side-menu search (as the passed specs TC_GRBI_295 / TC_CACC_031): hover the menu, type `word`, click the entry `path`. */
async function menu(app: App, word: string, path: string, marker: string): Promise<void> {
  await dashboard(app);
  await app.hover('#lft-dropdown', { note: 'Mouse over the side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', word, { insideModal: true, note: `Menu search: ${word}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: `Open ${path}` });
  await app.waitText(marker);
  await app.sleep(2);
}

/** Does the side-menu search offer the entry `path` for `word`? (the search stays open) */
async function menuHas(app: App, word: string, path: string): Promise<boolean> {
  await dashboard(app);
  await app.hover('#lft-dropdown', { note: 'Mouse over the side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', word, { insideModal: true, note: `Menu search: ${word}` });
  await app.sleep(2);
  if (app.failed) return false;
  const entry = app.page.locator(`xpath=//p[normalize-space()="${path}"]`);
  const n = Math.min(await entry.count().catch(() => 0), 5);
  for (let i = 0; i < n; i++) if (await entry.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** Esc, and Yes to "Are you sure you want to close?" when asked. */
async function closeDialog(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc Close' });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Are you sure you want to close? Yes' });
  await app.sleep(1.5);
}

/** Run `act` and collect the toasts it causes (.notifier__notification: text + kind success / warning / error),
 *  until one matches `re` (at most `ms`). Toasts already on the screen before `act` are not counted. */
async function toastsOf(app: App, act: () => Promise<void>, re: RegExp, ms = 10000): Promise<Toast[]> {
  const page = app.page;
  await page.evaluate(() => {
    const w = window as unknown as { __m4T?: Toast[]; __m4O?: MutationObserver };
    w.__m4T = [];
    w.__m4O?.disconnect();
    const before = new Set(document.querySelectorAll('.notifier__notification'));
    const grab = () => document.querySelectorAll('.notifier__notification').forEach((e) => {
      if (before.has(e)) return;
      const text = ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const kind = (/notifier__notification--(\w+)/.exec(String((e as HTMLElement).className)) || [])[1] || '';
      if (!text) return;
      const old = w.__m4T!.find((t) => t.text === text);
      if (!old) w.__m4T!.push({ text, kind });
      else if (!old.kind) old.kind = kind;
    });
    w.__m4O = new MutationObserver(grab);
    w.__m4O.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
  }).catch(() => undefined);
  const read = async (): Promise<Toast[]> => (await page.evaluate(() =>
    (window as unknown as { __m4T?: Toast[] }).__m4T || []).catch(() => [])) as Toast[];
  await act();
  for (let w = 0; w < ms && !(await read()).some((t) => re.test(t.text)); w += 250) await page.waitForTimeout(250);
  const out = await read();
  await app.note(`toasts: ${out.map((t) => `${t.kind || '?'}: ${t.text}`).join(' | ') || '(none)'}`);
  return out;
}
const toastText = (ts: Toast[]) => ts.map((t) => t.text).join(' | ');
const toastKind = (ts: Toast[], re: RegExp) => (ts.find((t) => re.test(t.text)) || { kind: '' }).kind;

/** The rows drawn in the page's grid (not in a dialog): {header text: cell text}, one per row-index. */
async function gridRows(app: App): Promise<Record<string, string>[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const heads: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) heads[h.getAttribute('col-id')!] = t;
    });
    const rows: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const idx = r.getAttribute('row-index')!;
      const rec = (rows[idx] = rows[idx] || {});
      r.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        rec[heads[id] || id] = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      });
    });
    return Object.values(rows);
  });
}

/** Value of the column whose header matches `re`. */
const col = (r: Record<string, string>, re: RegExp): string | undefined => {
  const k = Object.keys(r).find((x) => re.test(x));
  return k === undefined ? undefined : r[k];
};

/** Number of rows in the page's grid (ag-grid aria-rowcount, else the drawn rows). */
async function gridCount(app: App): Promise<number> {
  if (app.failed) return -1;
  return app.page.evaluate(() => {
    const g = [...document.querySelectorAll('[role=grid][aria-rowcount], [role=treegrid][aria-rowcount]')]
      .find((e) => !e.closest('ngb-modal-window') && (e as HTMLElement).getClientRects().length);
    if (g) return Number(g.getAttribute('aria-rowcount'));
    return new Set([...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window'))
      .map((r) => r.getAttribute('row-index'))).size;
  });
}

/** Is the open dialog showing `re` (inline text, a title / tooltip attribute, or the tooltip of a red "!" on hover)? */
async function marked(app: App, re: RegExp): Promise<boolean> {
  if (app.failed) return false;
  const inDom = await app.page.evaluate(([s, f]) => {
    const r = new RegExp(s, f);
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop();
    if (!m) return false;
    if (r.test((m as HTMLElement).innerText || '')) return true;
    return [...m.querySelectorAll('*')].some((e) => [...e.attributes].some((a) => r.test(a.value)));
  }, [re.source, re.flags] as [string, string]).catch(() => false);
  if (inDom) return true;
  const marks = app.page.locator('ngb-modal-window').last().locator('xpath=.//*[normalize-space(text())="!"]');
  const n = Math.min(await marks.count().catch(() => 0), 5);
  for (let i = 0; i < n; i++) {
    await marks.nth(i).hover().catch(() => undefined);
    await app.page.waitForTimeout(700);
    const tips = await app.page.locator('ngb-tooltip-window, .tooltip, [role=tooltip]').allInnerTexts().catch(() => [] as string[]);
    if (tips.some((t) => re.test(t))) return true;
  }
  return false;
}

/** Sheet: Master > Other Master > Route if the menu shows it; otherwise the URL /route (seen live: no menu entry when
 *  Control Room "Route Master" is No, the URL still opens - spec N1). */
async function openRouteList(app: App): Promise<void> {
  if (await menuHas(app, 'Route', 'Master / Other Master / Route')) {
    await app.click('xpath=//p[normalize-space()="Master / Other Master / Route"]', { insideModal: true, note: 'Open Master / Other Master / Route' });
  } else {
    await app.press('Escape', { note: 'No Route entry in the menu: close the menu search' });
    await app.goto('/route');
  }
  await app.waitText('Route List');
  await app.sleep(2);
}

test('Save a route with an empty name', { tag: ['@TC_MSTR_122', '@p2', '@masters', '@route'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_122', createsData: true });
  let before = -1;
  let ts: Toast[] = [];
  await test.step(`1. Open the Route List: Master > Other Master > Route if the menu shows it; otherwise type the URL /route (seen live) in the address bar`, async () => {
    await app.useCompany(CO);
    await openRouteList(app);
    before = await gridCount(app);
    await app.note(`Route List rows before: ${before}`);
  });

  await test.step(`2. Press F2; the "Create Route" dialog opens`, async () => {
    await app.press('F2', { note: 'F2' });
    await app.waitText('Create Route');
    await app.sleep(1.5);
  });

  await test.step(`3. Leave "Route *" empty`, async () => {
    await app.assertValue('#txtRouteName', '', { note: 'Route * is empty' });
  });

  await test.step(`4. Press F10 (Save)`, async () => {
    ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /Saved/i, 4000);
  });

  await test.step(`5. Look at the Route field and for any toast`, async () => {
    await app.assertVisible(DIALOG('Create Route'), { note: 'the dialog stays open' });
    if (app.failed) return;
    expect(toastText(ts), 'no "Record Saved" toast').not.toMatch(/Record Saved/i);
    expect(await marked(app, /Route name required|Route is required/i),
      'the Route field shows "Route name required !" (or a red "!" with tooltip "Route is required!")').toBe(true);
  });

  await test.step(`6. Press Esc, answer Yes if asked "Are you sure you want to close?", and check the list`, async () => {
    await closeDialog(app);
    await app.assertNotVisible(DIALOG('Create Route'), { note: 'the dialog is closed' });
    const after = await gridCount(app);
    const rows = await gridRows(app);
    if (app.failed) return;
    expect(after, 'the Route List has the same row count').toBe(before);
    expect(rows.filter((r) => col(r, /^Route$/i) === '').length, 'no blank route is created').toBe(0);
  });
  await dashboard(app);
});
