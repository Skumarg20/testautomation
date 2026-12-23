// TC_MSTR_157: Save without a code   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens / ids: HSN/SAC List and Create HSN/SAC (#inphsncode maxlength 8, #inphsnname maxlength 25, #btn-Save) as the
// passed TC_MSTR_154 / TC_MSTR_156 / TC_MSTR_164; side menu path as the passed TC_MSTR_009.
// Test data: the name typed is QA<ddHHmmss>-HSN-NOCODE (the sheet's QA-HSN-NOCODE): its first 8 characters are new each
// run, so a row saved by defect D2 (the name text in the code, cut to 8) is this run's and is found.
// Known issue (sheet, defect D2, seen once): focus jumped back to the empty code, the name text went into the code and
// "Record Saved Successfully." appeared. The expected result (save refused, nothing saved) is asserted.
// QUESTION: the refusal wording is not known (sheet refs: UNVERIFIED), so only "nothing saved" is checked, not a message.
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


/** Rows whose any cell shows exactly `text`. */
const rowsWith = (app: App, text: string) => app.page.locator(`xpath=//div[@role="row"][.//div[@col-id][normalize-space()="${text}"]]`).count();

test('Save without a code → Create HSN/SAC with the code empty and a name → Save is refused, nothing saved (no row with an empty code or with the name as code)',
  { tag: ['@TC_MSTR_157', '@p2', '@masters', '@hsn'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_157', createsData: true });
  const name = `QA${stamp()}-HSN-NOCODE`;
  const asCode = name.slice(0, 8);          // what defect D2 stores as the code (maxlength 8)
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

    await test.step('4. Press F2 (or click "Create/F2"): the "Create HSN/SAC" window opens', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create HSN/SAC');
      await app.sleep(1.5);
    });

    await test.step('5-6. Leave "HSN/SAC Code" (marked *) empty; click into "HSN/SAC Name" and type the name (watch which field the text goes into)', async () => {
      if (!app.failed) expect(await app.page.locator('#inphsncode').first().inputValue(), 'HSN/SAC Code is empty').toBe('');
      await app.click('#inphsnname', { insideModal: true, note: 'Click into HSN/SAC Name' });
      for (const k of name) await app.press(k);
      await app.sleep(1);
      if (app.failed) return;
      const code = await app.page.locator('#inphsncode').first().inputValue();
      const nm = await app.page.locator('#inphsnname').first().inputValue();
      await app.note(`After typing: HSN/SAC Code = "${code}", HSN/SAC Name = "${nm}"`);
    });

    await test.step('7. Click "Save" (F10)', async () => {
      notes = watchNotes(app);
      await app.click('#btn-Save', { insideModal: true, note: 'Save' });
      if (app.failed) return;
      await app.page.waitForTimeout(5000);
      const said = await notes();
      await app.note(`The app said: ${said.map((n) => `${n.kind}: ${n.text}`).join(' | ') || '(no toast)'}`);
      expect(said.filter((n) => /Saved Successfully/i.test(n.text)), 'Save is refused because the code is mandatory (no "Record Saved Successfully.")').toEqual([]);
    });

    await test.step('8. Close (Esc), set Search By to Name and search the name', async () => {
      await closeWindow(app);
      await searchBy(app, 'Name');
      await searchList(app, name);
      if (app.failed) return;
      expect(await rowsWith(app, name), 'nothing is saved: no row with this name (with an empty code or any code)').toBe(0);
      await searchBy(app, 'HSN Code');
      await searchList(app, asCode);
      if (app.failed) return;
      expect(await hsnCount(app, asCode), 'no row whose code is the name text').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteHsn(app, asCode);     // only a row the defect saved
      await os.home(app);
    });
  }
});
