// TC_MSTR_158: Non-numeric / invalid code   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens / ids: HSN/SAC List and Create HSN/SAC (#inphsncode maxlength 8, #inphsnname, #btn-Save) as the passed
// TC_MSTR_154 / TC_MSTR_156; 10 digits typed key by key and cut to 8 as the passed TC_MSTR_156.
// Test data: a code with letters made per run, AB<ddHHmm> (the sheet's ABCD12; ABCD12 itself was saved live on
// 2026-10-09 by defect D1, so a fixed code would find that old row), and the name QA-HSN-LETTERS-<ddHHmmss>.
// Known issue (sheet, defect D1): live 2026-10-09 the code with letters was ACCEPTED ("Record Saved Successfully.").
// The sheet's expected result (the code is refused and not listed) is asserted, so the test fails while D1 is open.
// QUESTION: the intended rule (digits only, 2/4/6/8 long) and the refusal wording are not decided (sheet refs), so the
// refusal is checked as "not saved, not listed", not by a message.
// Destructive only if the app wrongly saves: such a row is deleted at the end.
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


test('Non-numeric / invalid code → HSN/SAC Code with letters is refused and not listed; the code field keeps at most 8 characters',
  { tag: ['@TC_MSTR_158', '@p2', '@masters', '@hsn'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_158', createsData: true });
  const s = stamp();
  const code = `AB${s.slice(0, 6)}`;           // letters + digits, 8 characters
  const name = `QA-HSN-LETTERS-${s}`;
  let notes: () => Promise<Note[]> = async () => [];
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step('2. Open Master > Inventory Master > HSN/SAC (the "HSN/SAC List" opens, URL /mstr/hsn)', async () => {
      await openHsnList(app);
      if (app.failed) return;
      expect(app.page.url(), 'the HSN/SAC List is the /mstr/hsn screen').toContain('/mstr/hsn');
    });

    await test.step('3. In "Search By" pick "HSN Code"', async () => {
      await searchBy(app, 'HSN Code');
    });

    await test.step('4-7. Press F2: "Create HSN/SAC"; in "HSN/SAC Code" type the code with letters (ABCD12); in "HSN/SAC Name" type the name; click "Save" (F10)', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create HSN/SAC');
      await app.sleep(1.5);
      await app.fill('#inphsncode', code, { insideModal: true, note: `HSN/SAC Code ${code}` });
      await app.fill('#inphsnname', name, { insideModal: true, note: `HSN/SAC Name ${name}` });
      if (app.failed) return;
      const inBox = await app.page.locator('#inphsncode').first().inputValue();
      if (inBox !== code) {
        // the field itself did not take the letters: the code is refused at typing; Save would store another code
        await app.note(`The code field kept "${inBox}" for "${code}": letters refused while typing; not saved`);
      } else {
        notes = watchNotes(app);
        await app.click('#btn-Save', { insideModal: true, note: 'Save (F10)' });
        if (app.failed) return;
        await app.page.waitForTimeout(5000);
        const said = await notes();
        await app.note(`The app said: ${said.map((n) => `${n.kind}: ${n.text}`).join(' | ') || '(no toast)'}`);
        expect(said.filter((n) => /Saved Successfully/i.test(n.text)), `the code ${code} is refused (no "Record Saved Successfully.")`).toEqual([]);
      }
      await closeWindow(app);
      await searchList(app, code);
      if (app.failed) return;
      expect(await hsnCount(app, code), `the code ${code} is not listed`).toBe(0);
    });

    await test.step('8. Press F2 again, type 9988776655 (10 digits) in "HSN/SAC Code" and look at how many digits the field keeps; Esc', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create HSN/SAC');
      await app.sleep(1.5);
      await app.click('#inphsncode', { insideModal: true });
      await app.press('Control+A');
      for (const k of '9988776655') await app.press(k);
      if (!app.failed) {
        const kept = await app.page.locator('#inphsncode').first().inputValue();
        expect(kept.length, 'the code field keeps at most 8 characters (maxlength 8)').toBeLessThanOrEqual(8);
        expect(kept, 'the first 8 digits are kept').toBe('99887766');
      }
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteHsn(app, code);       // only a row the defect saved
      await os.home(app);
    });
  }
});
