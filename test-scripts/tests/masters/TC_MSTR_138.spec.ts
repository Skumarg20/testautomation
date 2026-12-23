// TC_MSTR_138: Empty station name   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none is meant to be saved; the row count of the Station list is read before and after (aria-rowcount).
// Screens (backend/knowledge/e2e_specs/route-station-area-masters.md, seen live 09-Oct-2026, app 4.3.598.b): Route List by /route
// (no menu entry while Route Master = No), #txtRouteName; Area List (Master > Other Master > Area) #autoCompleteRoute #txtAreaName;
// Station list (Master > Other Master > Station) #SearchBox, #txtStaionName (sic); F2 create, F10 Save / Update, Esc asks
// "Are you sure you want to close?"; Delete asks "Are you sure you want to delete the selected Record?" (#btnYes).
// Toast colour = the notifier class (--success green, --error red), as seen live on the Unit / HSN masters.
// Destructive: only if the app wrongly saves a blank station (then the run fails and the row is left to look at).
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

async function openStationList(app: App): Promise<void> {
  await menu(app, 'Station', 'Master / Other Master / Station', 'Station');
  await app.assertVisible(LIST_SEARCH, { note: 'the Station list with its Search box' });
}

test('Empty station name', { tag: ['@TC_MSTR_138', '@p2', '@masters', '@station'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_138', createsData: true });
  let before = -1;
  let ts: Toast[] = [];
  await test.step(`1. Open Master > Other Master > Station (URL /mstr/station); the "Station" list opens with a Search box`, async () => {
    await app.useCompany(CO);
    await openStationList(app);
    before = await gridCount(app);
    await app.note(`Station list rows before: ${before}`);
  });

  await test.step(`2. Press F2`, async () => {
    await app.press('F2', { note: 'F2' });
    await app.waitText('Create Station');
    await app.sleep(1.5);
  });

  await test.step(`3. Leave "Station *" empty`, async () => {
    await app.assertValue('#txtStaionName', '', { note: 'Station * is empty' });
  });

  await test.step(`4. Press F10 (Save)`, async () => {
    ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /Saved/i, 4000);
  });

  await test.step(`5. Look at the field and for a toast`, async () => {
    await app.assertVisible(DIALOG('Create Station'), { note: 'the dialog stays open' });
    if (app.failed) return;
    expect(toastText(ts), 'no "Record Saved" toast').not.toMatch(/Record Saved/i);
    // QUESTION: the inline text was not captured live (sheet: UNVERIFIED); any "required" mark is accepted
    expect(await marked(app, /required/i), 'the Station field is marked required').toBe(true);
  });

  await test.step(`6. Press Esc (Yes) and check the list`, async () => {
    await closeDialog(app);
    await app.assertNotVisible(DIALOG('Create Station'), { note: 'the dialog is closed' });
    const after = await gridCount(app);
    const rows = await gridRows(app);
    if (app.failed) return;
    expect(after, 'no blank station is added (same row count)').toBe(before);
    expect(rows.filter((r) => col(r, /^Station$/i) === '').length, 'no blank station row').toBe(0);
  });
  await dashboard(app);
});
