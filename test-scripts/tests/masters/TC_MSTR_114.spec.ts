// TC_MSTR_114: Non-numeric text in the amount   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW party per run, QA_OB_Txt_114_<time> (the sheet's QA_OB_Txt_1), Station Others,
// a random 10-digit test mobile (the sheet's 9876543210 may already belong to another ledger), On Account.
// Screens (backend/knowledge/e2e_specs/opening-balance-entry.md, seen live 08-Oct-2026): Master > Opening Balance > Ledger
// (/partymaster/opening-ledger), list Ledger Name / Station / Rs Balance / Action with #SearchBox; Create/F2 opens "Create Party",
// Edit/F3 "Modify Party"; fields #txtlegername #drpAccountGroup #ddlstation #txtMobile #ddlBalancingMethod #txtOpeningBalance
// #ddlIsDebitCredit; F10 Save -> "Record saved successfully."; Delete asks "Are you sure you want to delete the selected Record?".
// The menu is reached by the side-menu search (as the passed specs TC_GRBI_295 / TC_CACC_031).
// The "paste" of step 5 is keyboard.insertText (one text insert, no key events), the closest Playwright has to a paste.
// Destructive: creates (only if the app saves it) and deletes the party, only in the QA company.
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

/** In the open list: search `name`, its row's Delete, the confirmation, Yes. Returns the toasts. */
async function deleteListed(app: App, name: string): Promise<Toast[]> {
  await search(app, name);
  await app.click(ACT(name, DEL_BTN), { note: `Delete ${name}` });
  await app.waitText(ASK_DELETE);
  const ts = await toastsOf(app, () => app.click('#btnYes', { insideModal: true, note: 'Yes' }), /deleted|available|exist|error/i);
  await app.sleep(1.5);
  return ts;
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

test('Non-numeric text in the amount', { tag: ['@TC_MSTR_114', '@p2', '@masters', '@opening-balance'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_114', createsData: true });
  const party = os.freshName('QA_OB_Txt_114');
  const BOX = '#txtOpeningBalance';
  const held: string[] = [];
  let said: Toast[] = [];
  let saved = false;
  try {
    await test.step(`1. Open Master > Opening Balance > Ledger and click "Create/F2"`, async () => {
      await app.useCompany(CO);
      await openOpeningList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(2);
    });

    await test.step(`2. Fill Ledger Name QA_OB_Txt_1, Station Others, Mobile 9876543210, Balancing Method On Account`, async () => {
      await fillParty(app, party);
      await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
    });

    await test.step(`3. Click Opening Balance ₹ and type abc`, async () => {
      await app.click(BOX, { note: 'Opening Balance ₹' });
      for (const ch of 'abc') await app.press(ch, { target: BOX, note: `key ${ch}` });
      held.push(await app.readValue(BOX, 'ob_abc'));
    });

    await test.step(`4. Clear it and type 12a3.4b, then read what the field holds`, async () => {
      await app.fill(BOX, '12a3.4b', { note: 'Clear, type 12a3.4b key by key' });
      held.push(await app.readValue(BOX, 'ob_mixed'));
    });

    await test.step(`5. Clear it and paste the text 1,00x, then read it`, async () => {
      await app.press('Control+a', { target: BOX });
      await app.press('Delete', { target: BOX, note: 'Clear the field' });
      if (!app.failed) {
        await app.page.locator(BOX).first().focus();
        await app.page.keyboard.insertText('1,00x');   // pasted as one text
        await app.note('Pasted the text "1,00x"');
      }
      held.push(await app.readValue(BOX, 'ob_paste'));
    });

    await test.step(`6. Press F10 Save`, async () => {
      said = await toastsOf(app, () => app.press('F10', { note: 'F10 Save' }), /saved successfully/i, 6000);
      saved = /Record saved successfully/i.test(toastText(said));
      if (app.failed) return;
      const clean = held.every((v) => /^[\d.]*$/.test(v));
      // Expected 1: letters are not accepted - the field ignores them (empty, or only digits and the decimal point),
      // or Save shows a validation message (and then nothing is saved)
      expect(clean || (!saved && said.length > 0),
        `Opening Balance held ${JSON.stringify(held)}; Save said ${toastText(said) || '(nothing)'}`).toBe(true);
      // Expected 2: no party is saved with a text balance
      if (!clean) expect(saved, 'a party with letters in the balance is not saved').toBe(false);
    });

    await test.step(`7. If saved, search QA_OB_Txt_1 in the list and read ₹ Balance; then delete the party (TC_MSTR_116)`, async () => {
      await closeDialog(app);
      await search(app, party);
      if (app.failed) return;
      const rows = await rowsNamed(app, party);
      if (!saved) {
        expect(rows.length, 'not saved: the party is not in the list').toBe(0);
        return;
      }
      expect(rows.length, 'the saved party is listed once').toBe(1);
      const bal = col(rows[0], /Balance/i) ?? '';
      expect(bal, '₹ Balance is a number (with Dr / Cr), never "NaN" or text').toMatch(/^[\d,]+(\.\d+)?( (Dr|Cr))?$/);
      const ts = await deleteListed(app, party);   // then delete the party (TC_MSTR_116)
      if (app.failed) return;
      expect(toastText(ts), 'the party is deleted').toMatch(/Record deleted successfully/i);
    });
  } finally {
    await app.cleanup(async () => {
      await openOpeningList(app);
      await removeAll(app, party);
      await dashboard(app);
    });
  }
});
