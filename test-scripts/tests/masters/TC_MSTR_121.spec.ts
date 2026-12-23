// TC_MSTR_121: Rename a route that an area uses   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW route QA_Rt121A_<time> (the sheet's QA_Route_A, renamed to <name>2 = QA_Route_A2)
// and a NEW area QA_Ar121_<time> under it (the sheet's QA_Area_A). Control Room "Route/Area" = Yes (precondition), put back.
// Screens (backend/knowledge/e2e_specs/route-station-area-masters.md, seen live 09-Oct-2026, app 4.3.598.b): Route List by /route
// (no menu entry while Route Master = No), #txtRouteName; Area List (Master > Other Master > Area) #autoCompleteRoute #txtAreaName;
// Station list (Master > Other Master > Station) #SearchBox, #txtStaionName (sic); F2 create, F10 Save / Update, Esc asks
// "Are you sure you want to close?"; Delete asks "Are you sure you want to delete the selected Record?" (#btnYes).
// Toast colour = the notifier class (--success green, --error red), as seen live on the Unit / HSN masters.
// Destructive: creates and deletes the route and the area, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

type Toast = { text: string; kind: string };

const CO = 'QA Garment';   // the sheet's company (QA company; "any QA company works")

/** The list's own Search box (#SearchBox / "Search here.."), never the menu or Control Room search. */
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)]';

/** A grid row with a cell that shows exactly `t`. */
const ROWX = (t: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${t}"]]`;

const ROW = (t: string) => `xpath=${ROWX(t)}`;

const EDIT_BTN = 'starts-with(@id,"Grideditbtn") or contains(@title,"Edit") or contains(normalize-space(.),"Edit")';

const DEL_BTN = 'starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete") or normalize-space(.)="Delete"';

/** A row button (Edit/F3, Delete) of the row of `t`: same row-index, as the Action column may be a pinned part of the grid. */
const ACT = (t: string, btn: string) => `xpath=(//div[@role="row"][@row-index=(${ROWX(t)})[1]/@row-index]//button[${btn}])[1]`;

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

/** Header texts of the page's grid. */
async function headers(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')]
    .filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

/** Clean-up: delete every row named `name` in the open list (Delete -> Yes), if there is one. */
async function removeAll(app: App, name: string): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await search(app, name);
    if (!(await app.page.locator(ROW(name)).count().catch(() => 0))) return;
    await app.click(ACT(name, DEL_BTN), { optional: true, note: `Clean-up: delete ${name}` });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes' });
    await app.sleep(2.5);
  }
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

async function openAreaList(app: App): Promise<void> {
  await menu(app, 'Area', 'Master / Other Master / Area', 'Area List');
}

/** In the Route List: F2 -> "Create Route" -> Route * -> F10. Returns the toasts. */
async function createRoute(app: App, name: string): Promise<Toast[]> {
  await app.press('F2', { note: 'F2: Create Route' });
  await app.waitText('Create Route');
  await app.sleep(1.5);
  await app.fill('#txtRouteName', name, { insideModal: true, note: `Route * ${name}` });
  const ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /Record Saved Successfully|Exists/i);
  await app.sleep(1.5);
  return ts;
}

/** "Route Name *" of the area form: type the route and pick it from the "Search here.." list. */
async function pickRoute(app: App, route: string): Promise<void> {
  await app.click('#autoCompleteRoute', { insideModal: true, note: 'Route Name *' });
  await app.fill('#autoCompleteRoute', route, { insideModal: true, note: `Route Name ${route}` });
  await app.sleep(2);
  await app.click(`xpath=//*[@role="option" or self::li or self::button][normalize-space()="${route}"]`, { insideModal: true, note: `Pick ${route} from the list` });
  await app.sleep(1);
  await app.assertValue('#autoCompleteRoute', route, { note: `Route Name is ${route}` });
}

/** In the Area List: F2 -> "Create Area" -> route -> Area * (typed key by key) -> F10. Returns the toasts. */
async function createArea(app: App, route: string, area: string): Promise<Toast[]> {
  await app.press('F2', { note: 'F2: Create Area' });
  await app.waitText('Create Area');
  await app.sleep(1.5);
  await pickRoute(app, route);
  await app.fill('#txtAreaName', area, { insideModal: true, note: `Area * ${area} (key by key)` });
  const ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /Record Saved Successfully|Exists/i);
  await app.sleep(1.5);
  return ts;
}

test('Rename a route that an area uses', { tag: ['@TC_MSTR_121', '@p2', '@masters', '@route'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_121', createsData: true });
  const routeA = os.freshName('QA_Rt121A');
  const routeA2 = `${routeA}2`;
  const area = os.freshName('QA_Ar121');
  try {
    await test.step('Preconditions: Route/Area = Yes; a route QA_Route_A exists and an area QA_Area_A is saved under it (TC_MSTR_127)', async () => {
      await app.useCompany(CO);
      await app.ensureSetting('Route/Area = Yes', { note: 'Route/Area (setting 53) = Yes: Area under Master > Other Master (put back after the test)' });
      await openRouteList(app);
      const r = await createRoute(app, routeA);
      await openAreaList(app);
      const a = await createArea(app, routeA, area);
      if (app.failed) return;
      expect(toastText(r), `${routeA} is saved`).toMatch(/Record Saved Successfully/i);
      expect(toastText(a), `${area} is saved`).toMatch(/Record Saved Successfully/i);
    });

    await test.step(`1. Open the Route List: Master > Other Master > Route if the menu shows it; otherwise type the URL /route (seen live) in the address bar`, async () => {
      await openRouteList(app);
    });

    await test.step(`2. Click Edit on QA_Route_A`, async () => {
      await search(app, routeA);
      await app.click(ACT(routeA, EDIT_BTN), { note: `Edit ${routeA}` });
      await app.waitText('Modify Route');
      await app.sleep(1.5);
    });

    await test.step(`3. Change "Route *" to QA_Route_A2 and press F10 (Update)`, async () => {
      await app.fill('#txtRouteName', routeA2, { insideModal: true, note: `Route * ${routeA2}` });
      const ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Update' }), /Record Updated Successfully/i);
      if (app.failed) return;
      expect(toastText(ts), 'route rename gives "Record Updated Successfully."').toMatch(/Record Updated Successfully\./i);
    });

    await test.step(`4. Open Master > Other Master > Area (URL /mstr/area); the "Area List" opens with columns Area, Route, Action`, async () => {
      await openAreaList(app);
      if (app.failed) return;
      const h = await headers(app);
      for (const c of ['Area', 'Route', 'Action']) expect(h, `Area List column ${c}`).toContain(c);
    });

    await test.step(`5. Find QA_Area_A in the Area List and read its Route column`, async () => {
      await search(app, area);
      const rows = (await gridRows(app)).filter((r) => col(r, /^Area$/i) === area);
      if (app.failed) return;
      expect(rows.length, `${area} is not duplicated`).toBe(1);
      expect(col(rows[0], /^Route$/i), `${area} shows the new route name`).toBe(routeA2);
    });
  } finally {
    await app.cleanup(async () => {
      await openAreaList(app);
      await removeAll(app, area);
      await openRouteList(app);
      await removeAll(app, routeA2);
      await removeAll(app, routeA);
      await dashboard(app);
    });
  }
});
