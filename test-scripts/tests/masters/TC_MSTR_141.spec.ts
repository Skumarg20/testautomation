// TC_MSTR_141: Delete a station a ledger uses   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten from the old AI script (never run); no user decision in its header. Its flow (station, then a ledger on it, then
// Delete) is kept, with the sheet steps and fresh names.
// Test data the script makes itself: a NEW station QA_Stn141_<time> (QA_Stn_<date>) and a NEW Sundry Debtors ledger
// QA_Cust141_<time> (QA_Cust_<date>) on it, random 10-digit test mobile.
// Screens (backend/knowledge/e2e_specs/route-station-area-masters.md, seen live 09-Oct-2026, app 4.3.598.b): Route List by /route
// (no menu entry while Route Master = No), #txtRouteName; Area List (Master > Other Master > Area) #autoCompleteRoute #txtAreaName;
// Station list (Master > Other Master > Station) #SearchBox, #txtStaionName (sic); F2 create, F10 Save / Update, Esc asks
// "Are you sure you want to close?"; Delete asks "Are you sure you want to delete the selected Record?" (#btnYes).
// Toast colour = the notifier class (--success green, --error red), as seen live on the Unit / HSN masters.
// Destructive: creates the station and the ledger and deletes both at the end (ledger first), only in the QA company.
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

async function openLedgerList(app: App): Promise<void> {
  await dashboard(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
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

/** Station typeahead of a party form (#ddlstation, listbox > option): type it and pick it. */
async function pickStation(app: App, station: string): Promise<void> {
  await app.click('#ddlstation', { note: 'Station' });
  await app.fill('#ddlstation', station, { note: `Station ${station}` });
  await app.sleep(2);
  await app.click(`xpath=//*[@role="option" or self::li or self::button or self::a][normalize-space()="${station}"]`, { note: `Pick ${station}` });
  await app.sleep(1);
  await app.assertValue('#ddlstation', station, { note: `Station is ${station}` });
}

/** Ledger list: F2 Create Party, Sundry Debtors, the station, a test mobile, F10 Save. Returns the toasts. */
async function createLedger(app: App, name: string, station: string): Promise<Toast[]> {
  await openLedgerList(app);
  await app.press('F2', { note: 'F2: Create Party' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Group Sundry Debtors' });
  await pickStation(app, station);
  await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (10-digit test number)' });
  const ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /Record Saved Successfully/i);
  await closeDialog(app);
  return ts;
}

test('Delete a station a ledger uses', { tag: ['@TC_MSTR_141', '@p2', '@masters', '@station'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_141', createsData: true });
  const stn = os.freshName('QA_Stn141');
  const cust = os.freshName('QA_Cust141');
  let ts: Toast[] = [];
  try {
    await test.step('Preconditions: customer ledger QA_Cust_<date> uses station QA_Stn_<date> (TC_MSTR_136)', async () => {
      await app.useCompany(CO);
      await openStationList(app);
      const s = await createStation(app, stn);
      const l = await createLedger(app, cust, stn);
      if (app.failed) return;
      expect(toastText(s), `${stn} is saved`).toMatch(/Record Saved Successfully/i);
      expect(toastText(l), `${cust} is saved on ${stn}`).toMatch(/Record Saved Successfully/i);
    });

    await test.step(`1. Open Master > Other Master > Station (URL /mstr/station); the "Station" list opens with a Search box`, async () => {
      await openStationList(app);
    });

    await test.step(`2. Search QA_Stn_<date>`, async () => {
      await search(app, stn);
      await app.assertVisible(ROW(stn), { note: `${stn} is listed` });
    });

    await test.step(`3. Click Delete`, async () => {
      await app.click(ACT(stn, DEL_BTN), { note: `Delete on ${stn}` });
    });

    await test.step(`4. Click Yes in "Are you sure you want to delete the selected Record?"`, async () => {
      await app.waitText(ASK_DELETE);
      ts = await toastsOf(app, () => app.click('#btnYes', { insideModal: true, note: 'Yes' }), /Available|deleted/i);
    });

    await test.step(`5. Read the toast and search again`, async () => {
      await app.sleep(1.5);
      await search(app, stn);
      await app.assertVisible(ROW(stn), { note: 'the station stays listed' });
      await openLedgerList(app);
      await search(app, cust);
      const rows = await rowsNamed(app, cust);
      if (app.failed) return;
      expect(toastText(ts), 'red error toast "Ledger Are Available For This Station."').toMatch(/Ledger Are Available For This Station\./i);
      expect(toastKind(ts, /Available For This Station/i), 'a red (error) toast').toBe('error');
      expect(toastText(ts), 'the station is not deleted').not.toMatch(/Deleted Successfully/i);
      expect(rows.length, `${cust} is in the Ledger list`).toBe(1);
      expect(col(rows[0], /^Station$/i), 'the ledger still shows the station').toBe(stn);
    });
  } finally {
    await app.cleanup(async () => {
      await openLedgerList(app);
      await removeAll(app, cust);
      await openStationList(app);
      await removeAll(app, stn);
      await dashboard(app);
    });
  }
});
