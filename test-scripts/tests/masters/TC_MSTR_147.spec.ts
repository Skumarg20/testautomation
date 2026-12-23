// TC_MSTR_147: Duplicate unit name in the company   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens / ids: backend/knowledge/e2e_specs/unit-uqc-hsn-rate-masters.md (live 2026-10-09): #txtUnitName, UQC #addUnit,
// #btn-Save; "Unit duplicate (same or other letter case): toast 'Unit Already Exists !' (class --warning); form stays open".
// Test data the script makes itself: the existing unit of the precondition is a NEW unit per run (QD<ddHHmmss>, UQC
// BOX-BOX, made as in TC_MSTR_144) instead of the sheet's QAUNIT01; it is deleted at the end.
// Destructive: creates one unit in QA Billing General and deletes it again.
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

const unitRow = (name: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;
/** A unit name no other run uses: 2 letters + ddHHmmss = 10 characters (the Unit Name box keeps 10). */
const unitName = (prefix: string) => `${prefix}${stamp()}`.slice(0, 10);

/** Master > Inventory Master > Unit from the side menu ("Unit List"). */
async function openUnitList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Unit', { insideModal: true, note: 'Menu search: Unit' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Unit"]', { insideModal: true, note: 'Master > Inventory Master > Unit' });
  await app.waitText('Unit List');
  await app.sleep(2);
}

const unitCount = (app: App, name: string) => app.page.locator(`xpath=${unitRow(name)}`).count();

/** In the open Create/Modify Unit window: type `typed` in UQC and pick the option `option` from the drop-down. */
async function pickUqc(app: App, typed: string, option: string): Promise<void> {
  await app.fill('#addUnit', typed, { insideModal: true, note: `UQC: type ${typed}` });
  await app.sleep(1.5);
  await app.click(`xpath=(//*[@role="option" or self::li or contains(@class,"dropdown-item")][normalize-space()="${option}"])[1]`,
    { insideModal: true, note: `UQC: pick ${option}` });
  await app.sleep(1);
}

/** Test data: unit `name` with UQC BOX-BOX, made from the Unit List (Create/F2, Save); the window is closed after. */
async function createUnit(app: App, name: string): Promise<void> {
  await openUnitList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Unit');
  await app.sleep(1.5);
  await app.fill('#txtUnitName', name, { insideModal: true, note: `Unit Name ${name}` });
  await pickUqc(app, 'BOX', 'BOX-BOX');
  if (app.failed) return;
  const notes = watchNotes(app);
  await app.click('#btn-Save', { insideModal: true, note: 'Save' });
  if (app.failed) return;
  expect(await waitNote(app, notes, /Data Saved Successfully/i), `TEST DATA: unit ${name} saved`).toBeTruthy();
  await closeWindow(app);
}

/** Delete the unit `name` from the Unit List when it is listed (Delete, "Are you sure...?" Yes). */
async function deleteUnit(app: App, name: string): Promise<void> {
  await openUnitList(app);
  await searchList(app, name);
  if (!(await unitCount(app, name))) return;
  await app.click(`xpath=${unitRow(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click(YES, { insideModal: true, note: 'Yes' });
  await app.sleep(2.5);
}


test('Duplicate unit name in the company → same name, then the same name in lower case → yellow "Unit Already Exists !" both times, window stays open, only one unit listed',
  { tag: ['@TC_MSTR_147', '@p2', '@masters', '@unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_147', createsData: true });
  const unit = unitName('QD');
  const lower = unit.toLowerCase();
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
      await createUnit(app, unit);      // precondition: a user unit already exists (made now, as in TC_MSTR_144)
    });

    await test.step('2. Open Master > Inventory Master > Unit (the "Unit List" opens, URL /mstr/unit)', async () => {
      await openUnitList(app);
      if (app.failed) return;
      expect(app.page.url(), 'the Unit List is the /mstr/unit screen').toContain('/mstr/unit');
    });

    await test.step('3. Press F2 (or click "Create/F2"): the "Create Unit" window opens', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Unit');
      await app.sleep(1.5);
    });

    await test.step('4-6. In "Unit Name" type the existing name (same name); pick UQC "BOX-BOX"; click "Save" (F10)', async () => {
      await app.fill('#txtUnitName', unit, { insideModal: true, note: `Unit Name ${unit} (same name)` });
      await pickUqc(app, 'BOX', 'BOX-BOX');
      if (app.failed) return;
      const notes = watchNotes(app);
      await app.click('#btn-Save', { insideModal: true, note: 'Save' });
      if (app.failed) return;
      const warn = await waitNote(app, notes, /Unit Already Exists/i);
      expect(warn, 'toast "Unit Already Exists !" on the first save').toBeTruthy();
      expect(warn!.kind, 'it is a yellow warning toast').toBe('warning');
      expect((await notes()).filter((n) => /Saved Successfully/i.test(n.text)), 'nothing saved').toEqual([]);
      await expect(app.page.getByText('Create Unit').first(), 'the "Create Unit" window stays open').toBeVisible();
    });

    await test.step('7. Change the name to lower case and click "Save" again', async () => {
      await app.fill('#txtUnitName', lower, { insideModal: true, note: `Unit Name ${lower} (lower case)` });
      if (app.failed) return;
      const notes = watchNotes(app);
      await app.click('#btn-Save', { insideModal: true, note: 'Save again' });
      if (app.failed) return;
      const warn = await waitNote(app, notes, /Unit Already Exists/i);
      expect(warn, 'toast "Unit Already Exists !" on the lower-case save too (the check ignores letter case)').toBeTruthy();
      expect(warn!.kind, 'it is a yellow warning toast').toBe('warning');
      expect((await notes()).filter((n) => /Saved Successfully/i.test(n.text)), 'no second unit is created').toEqual([]);
      await expect(app.page.getByText('Create Unit').first(), 'the "Create Unit" window stays open').toBeVisible();
    });

    await test.step('8. Close the window (Esc) and search the list for the unit name', async () => {
      await closeWindow(app);
      await searchList(app, unit);
      if (app.failed) return;
      expect(await unitCount(app, unit), 'the list still has only one unit of this name').toBe(1);
      expect(await unitCount(app, lower), 'no lower-case twin was created').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteUnit(app, lower);
      await deleteUnit(app, unit);
      await os.home(app);
    });
  }
});
