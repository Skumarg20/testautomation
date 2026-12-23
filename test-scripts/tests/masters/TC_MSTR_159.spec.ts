// TC_MSTR_159: Duplicate code   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens / ids: HSN/SAC List and Create HSN/SAC (#inphsncode, #inphsnname, #btn-Save, "Record Saved Successfully.") as the
// passed TC_MSTR_154 / TC_MSTR_156 / TC_MSTR_009.
// Test data the script makes itself: HSN code 9xxxxxxx with name QA-HSN-1-<ddHHmmss> (the sheet's 99887766 / QA-HSN-1),
// then the same code with QA-HSN-2-<ddHHmmss>. Clean-up deletes every row of the code.
// The sheet's expected result is "record the result: either refused with a message, or a second row 99887766 / QA-HSN-2 is
// saved" (live 2026-10-09: ACCEPTED). The test asserts that one of the two happened CLEANLY: refused = a message and still
// one row; accepted = "Record Saved Successfully." and a second row with the new name. A silent refusal, or a save message
// without the row (or a row without the message), fails.
// QUESTION: the rule (may two HSN rows share a code?) is undecided (sheet: NEEDS DECISION 5); which outcome is right
// cannot be asserted until it is decided. The outcome is logged.
// Destructive: creates HSN codes in QA Billing General and deletes them again.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const YES = `${M} #btnYes >> visible=true`;

type Note = { kind: string; text: string };
/** Toasts (.notifier__notification) shown from now on, with their kind (success / warning / error, from the class). */
function watchNotes(app: App): () => Promise<Note[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __m5N?: { kind: string; text: string }[]; __m5O?: MutationObserver };
    document.querySelectorAll('.notifier__notification').forEach((e) => e.setAttribute('data-m5old', '1'));
    w.__m5N = [];
    w.__m5O?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification:not([data-m5old])').forEach((e) => {
      const text = ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const kind = (/notifier__notification--(\w+)/.exec(String(e.className)) || [])[1] || '';
      if (text && !w.__m5N!.some((x) => x.text === text)) w.__m5N!.push({ kind, text });
    });
    w.__m5O = new MutationObserver(grab);
    w.__m5O.observe(document.body, { childList: true, subtree: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return (await page.evaluate(() => (window as unknown as { __m5N?: { kind: string; text: string }[] }).__m5N || []).catch(() => [])) as Note[];
  };
}
/** The first toast matching `re` within `ms` (undefined when none came). */
async function waitNote(app: App, read: () => Promise<Note[]>, re: RegExp, ms = 10000): Promise<Note | undefined> {
  for (let t = 0; t <= ms; t += 250) {
    const hit = (await read()).find((n) => re.test(n.text));
    if (hit) return hit;
    await app.page.waitForTimeout(250);
  }
  return undefined;
}
/** Text of the open windows (an alert can be a window, not a toast). */
async function windowsText(app: App): Promise<string> {
  return (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
}

/** A name no other run uses: <prefix><ddHHmmss>. */
function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Leave the open window with Esc (answers Yes when it asks to close). */
async function closeWindow(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1);
}

/** Type `text` in the list's Search box. */
async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

const hsnRow = (code: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${code}"]]`;
/** An 8-digit HSN code no other run uses: 9 + 7 digits of the clock (seconds). */
const freshHsn = () => `9${String(Math.floor(Date.now() / 1000)).slice(-7)}`;

/** Master > Inventory Master > HSN/SAC from the side menu ("HSN/SAC List"), as the passed TC_MSTR_009 does. */
async function openHsnList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'HSN', { insideModal: true, note: 'Menu search: HSN' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / HSN/SAC"]', { insideModal: true, note: 'Master > Inventory Master > HSN/SAC' });
  await app.waitText('HSN/SAC List');
  await app.sleep(2);
}

/** The list's "Search By" drop-down (Name / HSN Code). TODO live: its id was not read; it is the select offering "HSN Code". */
async function searchBy(app: App, by: 'HSN Code' | 'Name'): Promise<void> {
  await app.select('xpath=(//select[option[normalize-space()="HSN Code"]])[1]', by, { note: `Search By ${by}` });
  await app.sleep(1);
}

const hsnCount = (app: App, code: string) => app.page.locator(`xpath=${hsnRow(code)}`).count();
/** Rows showing both `code` and `name`. */
const hsnNameCount = (app: App, code: string, name: string) =>
  app.page.locator(`xpath=${hsnRow(code)}[.//div[@col-id][normalize-space()="${name}"]]`).count();

/** In the HSN/SAC List: F2, code, name, Save; returns the toasts seen. The window is left as the app leaves it. */
async function saveHsn(app: App, code: string, name: string): Promise<() => Promise<Note[]>> {
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create HSN/SAC');
  await app.sleep(1.5);
  await app.fill('#inphsncode', code, { insideModal: true, note: `HSN/SAC Code ${code}` });
  await app.fill('#inphsnname', name, { insideModal: true, note: `HSN/SAC Name ${name}` });
  const notes = watchNotes(app);
  await app.click('#btn-Save', { insideModal: true, note: 'Save (F10)' });
  await app.sleep(1);
  return notes;
}

/** Test data: HSN `code` / `name`, saved from the HSN/SAC List ("Record Saved Successfully."). */
async function createHsn(app: App, code: string, name: string): Promise<void> {
  await openHsnList(app);
  const notes = await saveHsn(app, code, name);
  if (app.failed) return;
  expect(await waitNote(app, notes, /Record Saved Successfully/i), `TEST DATA: HSN ${code} saved`).toBeTruthy();
  await closeWindow(app);
}

/** Delete every row of HSN `code` (Delete, "Are you sure you want to delete the selected Record?" Yes). */
async function deleteHsn(app: App, code: string): Promise<void> {
  await openHsnList(app);
  await searchList(app, code);
  for (let i = 0; i < 4 && (await hsnCount(app, code)); i++) {
    await app.click(`xpath=(${hsnRow(code)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: `Delete HSN ${code}` });
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click(YES, { insideModal: true, note: 'Yes' });
    await app.sleep(2.5);
    await searchList(app, code);
    if (app.failed) return;
  }
}


test('Duplicate code → save a second HSN/SAC with an existing code → either refused with a message (one row) or saved as a second row with the new name',
  { tag: ['@TC_MSTR_159', '@p2', '@masters', '@hsn'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_159', createsData: true });
  const s = stamp();
  const code = freshHsn();
  const name1 = `QA-HSN-1-${s}`;
  const name2 = `QA-HSN-2-${s}`;
  let said: Note[] = [];
  let shown = '';
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
      await createHsn(app, code, name1);     // precondition: an HSN code exists (made now)
    });

    await test.step('2. Open Master > Inventory Master > HSN/SAC (the "HSN/SAC List" opens, URL /mstr/hsn)', async () => {
      await openHsnList(app);
      if (app.failed) return;
      expect(app.page.url(), 'the HSN/SAC List is the /mstr/hsn screen').toContain('/mstr/hsn');
    });

    await test.step('3. In "Search By" pick "HSN Code"', async () => {
      await searchBy(app, 'HSN Code');
    });

    await test.step('4-7. Press F2: "Create HSN/SAC"; in "HSN/SAC Code" type the same code; in "HSN/SAC Name" type QA-HSN-2; click "Save" (F10)', async () => {
      const notes = await saveHsn(app, code, name2);
      if (app.failed) return;
      await app.page.waitForTimeout(5000);
      said = await notes();
      shown = await windowsText(app);
      await app.note(`The app said: ${said.map((n) => `${n.kind}: ${n.text}`).join(' | ') || '(no toast)'}; windows: ${shown.slice(0, 200)}`);
      await closeWindow(app);
    });

    await test.step('8. Search the list by HSN Code', async () => {
      await searchBy(app, 'HSN Code');
      await searchList(app, code);
      if (app.failed) return;
      const rows = await hsnCount(app, code);
      const saved = said.some((n) => /Saved Successfully/i.test(n.text));
      await app.note(`RESULT: duplicate code ${code} ${saved ? 'ACCEPTED' : 'REFUSED'}; rows of the code: ${rows}`);
      expect(await hsnNameCount(app, code, name1), 'the first row (code / QA-HSN-1) is still listed').toBe(1);
      if (saved) {
        expect(rows, 'saved: a second row of the code is listed').toBe(2);
        expect(await hsnNameCount(app, code, name2), 'saved: the second row shows the new name QA-HSN-2').toBe(1);
      } else {
        expect(said.length > 0 || /already|exist|duplicate/i.test(shown), 'refused: with a message (a toast, or an alert saying the code exists)').toBe(true);
        expect(rows, 'refused: still only one row of the code').toBe(1);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await deleteHsn(app, code);
      await os.home(app);
    });
  }
});
