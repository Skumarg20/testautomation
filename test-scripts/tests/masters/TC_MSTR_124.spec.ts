// TC_MSTR_124: Delete a route that an area uses   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW route QA_Rt124A_<time> (the sheet's QA_Route_A) with a NEW area QA_Ar124_<time>
// (QA_Area_A) under it. Control Room "Route/Area" = Yes (precondition), put back.
// Screens (backend/knowledge/e2e_specs/route-station-area-masters.md, seen live 09-Oct-2026, app 4.3.598.b): Route List by /route
// (no menu entry while Route Master = No), #txtRouteName; Area List (Master > Other Master > Area) #autoCompleteRoute #txtAreaName;
// Station list (Master > Other Master > Station) #SearchBox, #txtStaionName (sic); F2 create, F10 Save / Update, Esc asks
// "Are you sure you want to close?"; Delete asks "Are you sure you want to delete the selected Record?" (#btnYes).
// Toast colour = the notifier class (--success green, --error red), as seen live on the Unit / HSN masters.
// The toast text is the sheet's, doubled word included ("AreaArea ...", known cosmetic defect D2).
// Destructive: creates both and deletes them at the end (area first), only in the QA company.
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

const DEL_BTN = 'starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete") or normalize-space(.)="Delete"';

/** A row button (Edit/F3, Delete) of the row of `t`: same row-index, as the Action column may be a pinned part of the grid. */
const ACT = (t: string, btn: string) => `xpath=(//div[@role="row"][@row-index=(${ROWX(t)})[1]/@row-index]//button[${btn}])[1]`;

const ASK_DELETE = 'Are you sure you want to delete the selected Record?';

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

test('Delete a route that an area uses', { tag: ['@TC_MSTR_124', '@p2', '@masters', '@route'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_124', createsData: true });
  const routeA = os.freshName('QA_Rt124A');
  const area = os.freshName('QA_Ar124');
  try {
    await test.step('Preconditions: Route/Area = Yes; route QA_Route_A has at least one area (QA_Area_A) saved under it', async () => {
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

    await test.step(`2. Search QA_Route_A`, async () => {
      await search(app, routeA);
      await app.assertVisible(ROW(routeA), { note: `${routeA} is listed` });
    });

    await test.step(`3. Click Delete on its row`, async () => {
      await app.click(ACT(routeA, DEL_BTN), { note: `Delete on ${routeA}` });
    });

    let ts: Toast[] = [];
    await test.step(`4. In "Are you sure you want to delete the selected Record?" click Yes`, async () => {
      await app.waitText(ASK_DELETE);
      ts = await toastsOf(app, () => app.click('#btnYes', { insideModal: true, note: 'Yes' }), /Available|deleted/i);
    });

    await test.step(`5. Read the toast and search the list again`, async () => {
      await app.sleep(1.5);
      await search(app, routeA);
      await app.assertVisible(ROW(routeA), { note: `${routeA} is still listed` });
      await openAreaList(app);
      await search(app, area);
      const rows = (await gridRows(app)).filter((r) => col(r, /^Area$/i) === area);
      if (app.failed) return;
      expect(toastText(ts), 'red error toast "AreaArea Available For This Route."').toMatch(/AreaArea Available For This Route\./);
      expect(toastKind(ts, /Available For This Route/i), 'a red (error) toast').toBe('error');
      expect(toastText(ts), 'the route is not deleted').not.toMatch(/Deleted Successfully/i);
      expect(rows.length, `${area} is in the Area List`).toBe(1);
      expect(col(rows[0], /^Route$/i), `${area} still shows ${routeA}`).toBe(routeA);
    });
  } finally {
    await app.cleanup(async () => {
      await openAreaList(app);
      await removeAll(app, area);
      await openRouteList(app);
      await removeAll(app, routeA);
      await dashboard(app);
    });
  }
});
