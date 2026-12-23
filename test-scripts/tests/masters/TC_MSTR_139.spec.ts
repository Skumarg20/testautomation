// TC_MSTR_139: Duplicate station name (same and other case)   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW station QA_StnDup139_<time> (the sheet's QA_Stn_Dup); its lower-case twin is typed
// for the second attempt.
// Screens (backend/knowledge/e2e_specs/route-station-area-masters.md, seen live 09-Oct-2026, app 4.3.598.b): Route List by /route
// (no menu entry while Route Master = No), #txtRouteName; Area List (Master > Other Master > Area) #autoCompleteRoute #txtAreaName;
// Station list (Master > Other Master > Station) #SearchBox, #txtStaionName (sic); F2 create, F10 Save / Update, Esc asks
// "Are you sure you want to close?"; Delete asks "Are you sure you want to delete the selected Record?" (#btnYes).
// Toast colour = the notifier class (--success green, --error red), as seen live on the Unit / HSN masters.
// Destructive: creates the station and deletes it at the end, only in the QA company.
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

/** Drawn rows with a cell that shows exactly `name` (any letter case with `anyCase`). */
async function rowsNamed(app: App, name: string, anyCase = false): Promise<Record<string, string>[]> {
  const same = (v: string) => (anyCase ? v.toLowerCase() === name.toLowerCase() : v === name);
  return (await gridRows(app)).filter((r) => Object.values(r).some(same));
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

async function openStationList(app: App): Promise<void> {
  await menu(app, 'Station', 'Master / Other Master / Station', 'Station');
  await app.assertVisible(LIST_SEARCH, { note: 'the Station list with its Search box' });
}

/** In the Station list: F2 -> "Create Station" -> Station * -> F10. Returns the toasts. */
async function createStation(app: App, name: string): Promise<Toast[]> {
  await app.press('F2', { note: 'F2: Create Station' });
  await app.waitText('Create Station');
  await app.sleep(1.5);
  await app.fill('#txtStaionName', name, { insideModal: true, note: `Station * ${name}` });
  const ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /Record Saved Successfully|Exists/i);
  await app.sleep(1.5);
  return ts;
}

test('Duplicate station name (same and other case)', { tag: ['@TC_MSTR_139', '@p2', '@masters', '@station'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_139', createsData: true });
  const dup = os.freshName('QA_StnDup139');
  const lower = dup.toLowerCase();
  let ts1: Toast[] = [];
  let ts2: Toast[] = [];
  try {
    await test.step('Preconditions: station QA_Stn_Dup exists', async () => {
      await app.useCompany(CO);
      await openStationList(app);
      const ts = await createStation(app, dup);
      if (!app.failed) expect(toastText(ts), `${dup} is saved`).toMatch(/Record Saved Successfully/i);
    });

    await test.step(`1. Open Master > Other Master > Station (URL /mstr/station); the "Station" list opens with a Search box`, async () => {
      await openStationList(app);
    });

    await test.step(`2. Press F2`, async () => {
      await app.press('F2', { note: 'F2' });
      await app.waitText('Create Station');
      await app.sleep(1.5);
    });

    await test.step(`3. Type QA_Stn_Dup in "Station *" and press F10`, async () => {
      await app.fill('#txtStaionName', dup, { insideModal: true, note: `Station * ${dup}` });
      ts1 = await toastsOf(app, () => app.press('F10', { note: 'F10' }), /Already Exists|Saved/i);
    });

    await test.step(`4. Read the toast`, async () => {
      await app.assertVisible(DIALOG('Create Station'), { note: 'the dialog stays open' });
      if (app.failed) return;
      expect(toastText(ts1), 'same case: red toast "Station Already Exists!"').toMatch(/Station Already Exists!/i);
      expect(toastKind(ts1, /Already Exists/i), 'a red (error) toast').toBe('error');
      expect(toastText(ts1), 'nothing saved').not.toMatch(/Record Saved/i);
    });

    await test.step(`5. Change it to qa_stn_dup (lower case) and press F10`, async () => {
      await app.fill('#txtStaionName', lower, { insideModal: true, note: `Station * ${lower}` });
      ts2 = await toastsOf(app, () => app.press('F10', { note: 'F10' }), /Already Exists|Saved/i);
    });

    await test.step(`6. Read the toast; press Esc (Yes) and search the list`, async () => {
      await app.assertVisible(DIALOG('Create Station'), { note: 'the dialog stays open' });
      const ok = !app.failed;
      if (ok) {
        expect(toastText(ts2), 'lower case: red toast "Station Already Exists!"').toMatch(/Station Already Exists!/i);
        expect(toastKind(ts2, /Already Exists/i), 'a red (error) toast').toBe('error');
        expect(toastText(ts2), 'nothing saved').not.toMatch(/Record Saved/i);
      }
      await closeDialog(app);
      await search(app, lower);
      const rows = await rowsNamed(app, lower, true);
      if (app.failed) return;
      expect(rows.length, 'only one QA_Stn_Dup in the list (the check ignores letter case)').toBe(1);
      expect(Object.values(rows[0]), 'it is the station made first').toContain(dup);
    });
  } finally {
    await app.cleanup(async () => {
      await openStationList(app);
      await removeAll(app, lower);
      await removeAll(app, dup);
      await dashboard(app);
    });
  }
});
