// TC_MSTR_115: Amount with more than 3 decimals   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: two NEW parties per run, QA_OB_Dec_115_<time> (100.12345 Dr) and QA_OB_Dec_115_<time>_2
// (100.1236 Dr) - the sheet's QA_OB_Dec_1 and "a second party"; Station Others, random test mobile, On Account.
// Screens (backend/knowledge/e2e_specs/opening-balance-entry.md, seen live 08-Oct-2026): Master > Opening Balance > Ledger
// (/partymaster/opening-ledger), list Ledger Name / Station / Rs Balance / Action with #SearchBox; Create/F2 opens "Create Party",
// Edit/F3 "Modify Party"; fields #txtlegername #drpAccountGroup #ddlstation #txtMobile #ddlBalancingMethod #txtOpeningBalance
// #ddlIsDebitCredit; F10 Save -> "Record saved successfully."; Delete asks "Are you sure you want to delete the selected Record?".
// The menu is reached by the side-menu search (as the passed specs TC_GRBI_295 / TC_CACC_031).
// Amounts are typed key by key (app.press), not with app.fill: fill() puts a number in at once when the box shows another
// number, which would hide whether typing stops at 3 decimals.
// Derived values: 100.12345 is 100.123 both rounded and truncated to 3 decimals; 100.1236 is 100.124 rounded, 100.123 truncated.
// Destructive: creates and deletes the two parties, only in the QA company.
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

async function openOpeningList(app: App): Promise<void> {
  await menu(app, 'Opening Balance', 'Master / Opening Balance / Ledger', 'Opening Balance');
  await app.assertVisible(LIST_SEARCH, { note: 'the Opening Balance list with its Search box' });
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

/** Create Party form: Ledger Name, Sundry Debtors (default), Station Others, a 10-digit test mobile. */
async function fillParty(app: App, name: string): Promise<void> {
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account group Sundry Debtors (party ledger)' });
  await pickStation(app, 'Others');
  await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (10-digit test number)' });
}

test('Amount with more than 3 decimals', { tag: ['@TC_MSTR_115', '@p2', '@masters', '@opening-balance'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_115', createsData: true });
  const p1 = os.freshName('QA_OB_Dec_115');
  const p2 = `${p1}_2`;
  const BOX = '#txtOpeningBalance';
  const THREE = /^\d{1,3}(,\d{3})*\.\d{3} (Dr|Cr)$/;
  let bal1 = '';

  /** Type `amount` key by key into Opening Balance ₹. */
  const typeAmount = async (amount: string) => {
    await app.click(BOX, { note: 'Opening Balance ₹' });
    await app.press('Control+a', { target: BOX });
    for (const ch of amount) await app.press(ch, { target: BOX, note: `key ${ch}` });
  };
  /** Edit/F3 of the party in the list: the saved amount in the form; Esc. */
  const reopened = async (name: string): Promise<string> => {
    await search(app, name);
    await app.click(ACT(name, EDIT_BTN), { note: `Edit/F3 ${name}` });
    await app.waitText('Modify Party');
    await app.sleep(2);
    const v = await app.readValue(BOX, 'ob_saved');
    await closeDialog(app);
    return v;
  };
  try {
    await test.step(`1. Open Master > Opening Balance > Ledger (page heading "Opening Balance", list with columns Ledger Name, Station, ₹ Balance, Action)`, async () => {
      await app.useCompany(CO);
      await openOpeningList(app);
      if (app.failed) return;
      const h = await headers(app);
      for (const c of ['Ledger Name', 'Station', 'Balance', 'Action']) {
        expect(h.some((x) => x.includes(c)), `list column ${c} (columns: ${JSON.stringify(h)})`).toBe(true);
      }
    });

    await test.step(`2. Click "Create/F2" (or press F2): the "Create Party" form opens`, async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(2);
    });

    await test.step(`3. Ledger Name: type QA_OB_Dec_1`, async () => {
      await app.fill('#txtlegername', p1, { note: `Ledger Name ${p1}` });
    });

    await test.step(`4. Account group: keep "Sundry Debtors" (party ledger)`, async () => {
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account group Sundry Debtors' });
    });

    await test.step(`5. Station: type "Others" and pick it from the drop-down list`, async () => {
      await pickStation(app, 'Others');
    });

    await test.step(`6. Mobile: type 9876543210`, async () => {
      await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (10-digit test number)' });
    });

    await test.step(`7. Balancing Method: select "On Account"`, async () => {
      await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
    });

    await test.step(`8. Opening Balance ₹: type 100.12345`, async () => {
      await typeAmount('100.12345');
    });

    await test.step(`9. Dr/Cr select next to the amount: choose "Dr"`, async () => {
      await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
    });

    await test.step(`10. Before saving, read what the Opening Balance ₹ field shows (does typing stop at 3 decimals?)`, async () => {
      const typed = await app.readValue(BOX, 'ob_typed');
      if (app.failed) return;
      await app.note(`100.12345 typed: the field shows ${typed} (${typed === '100.123' ? 'typing stopped at 3 decimals' : 'all decimals taken'})`);
      // Expected 2 (record which): blocked while typing (100.123) or taken whole and cut / rounded on save
      expect(['100.12345', '100.123'], 'Opening Balance ₹ before saving').toContain(typed);
    });

    await test.step(`11. Press F10 or click "F10 Save"`, async () => {
      const ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /saved successfully/i);
      if (!app.failed) expect(toastText(ts), 'the party is saved').toMatch(/Record saved successfully/i);
      await closeDialog(app);
    });

    await test.step(`12. Back on Master > Opening Balance > Ledger, type QA_OB_Dec_1 in the "Search" box`, async () => {
      await search(app, p1);
    });

    await test.step(`13. Read the "₹ Balance" column of the party row`, async () => {
      const rows = await rowsNamed(app, p1);
      if (app.failed) return;
      expect(rows.length, `${p1} is listed once`).toBe(1);
      bal1 = col(rows[0], /Balance/i) ?? '';
      expect(bal1, 'the list shows the amount with 3 decimals').toMatch(THREE);
      // 100.12345 to 3 decimals is 100.123 whether rounded or truncated
      expect(bal1, '₹ Balance of 100.12345 Dr').toBe('100.123 Dr');
    });

    await test.step(`14. Click "Edit/F3", read the saved amount, then press Esc`, async () => {
      const form = await reopened(p1);
      if (app.failed) return;
      expect(os.num(form), `the reopened form shows the listed amount (${bal1})`).toBe(os.num(bal1));
    });

    await test.step(`15. Repeat with a second party and 100.1236 to tell rounding from truncation`, async () => {
      await app.press('F2', { note: 'Create/F2: the second party' });
      await app.waitText('Create Party');
      await app.sleep(2);
      await fillParty(app, p2);
      await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
      await typeAmount('100.1236');
      await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
      const typed = await app.readValue(BOX, 'ob_typed2');
      const ts = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /saved successfully/i);
      await closeDialog(app);
      await search(app, p2);
      const rows = await rowsNamed(app, p2);
      if (app.failed) return;
      expect(['100.1236', '100.123'], '100.1236 before saving: taken whole or stopped at 3 decimals').toContain(typed);
      expect(toastText(ts), 'the second party is saved').toMatch(/Record saved successfully/i);
      expect(rows.length, `${p2} is listed once`).toBe(1);
      const bal2 = col(rows[0], /Balance/i) ?? '';
      // QUESTION: the sheet leaves the rule open (rounding 100.124 vs truncation 100.123); both are accepted, the run records which
      await app.note(`100.1236 is listed as ${bal2}: ${bal2.startsWith('100.124') ? 'ROUNDED' : 'TRUNCATED (or blocked while typing)'}`);
      expect(bal2, 'the list shows 3 decimals').toMatch(THREE);
      expect(['100.123 Dr', '100.124 Dr'], '₹ Balance of 100.1236 Dr: truncated or rounded').toContain(bal2);
      const form = await reopened(p2);
      if (app.failed) return;
      expect(os.num(form), `the reopened form shows the listed amount (${bal2})`).toBe(os.num(bal2));
    });
  } finally {
    await app.cleanup(async () => {
      await openOpeningList(app);
      await removeAll(app, p2);
      await removeAll(app, p1);
      await dashboard(app);
    });
  }
});
