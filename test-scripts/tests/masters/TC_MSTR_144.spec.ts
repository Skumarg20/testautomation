// TC_MSTR_144: Create a unit: Unit Name, UQC, Save   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens / ids: backend/knowledge/e2e_specs/unit-uqc-hsn-rate-masters.md (live 2026-10-09): Unit List (/mstr/unit), "Create/F2",
// Create Unit #txtUnitName (maxlength 10), UQC typeahead #addUnit ("<code>-<desc>" options after one key), #btn-Save,
// toast "Data Saved Successfully !" (class notifier__notification--success), Modify Unit on Edit/F3.
// Menu path as the passed TC_MSTR_009 opens HSN/SAC (side menu search, "Master / Inventory Master / ...").
// Test data the script makes itself: a NEW unit per run (QU<ddHHmmss>, 10 characters: the field keeps 10), deleted at the end.
// Data note: the sheet's QAUNIT01 is replaced by the fresh name so a rerun never meets the unit of an earlier run.
// Known issue (sheet, defect D3): the list's UQC cell was EMPTY for user units on 2026-10-09; the sheet's expected value
// "BOX-BOX" is asserted, so the test fails while D3 is open.
// Destructive: creates one unit in QA Billing General and deletes it again.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const unitRow = (name: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;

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
async function waitNote(app: App, read: () => Promise<Note[]>, re: RegExp, ms = 10000): Promise<Note | undefined> {
  for (let t = 0; t <= ms; t += 250) {
    const hit = (await read()).find((n) => re.test(n.text));
    if (hit) return hit;
    await app.page.waitForTimeout(250);
  }
  return undefined;
}

/** A unit name no other run uses: 2 letters + ddHHmmss = 10 characters. */
function unitName(prefix: string): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${prefix}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`.slice(0, 10);
}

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

async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

const rowCount = (app: App, name: string) => app.page.locator(`xpath=${unitRow(name)}`).count();

/** In the open Create/Modify Unit window: type `typed` in UQC and pick the option `option` from the drop-down. */
async function pickUqc(app: App, typed: string, option: string): Promise<void> {
  await app.fill('#addUnit', typed, { insideModal: true, note: `UQC: type ${typed}` });
  await app.sleep(1.5);
  await app.click(`xpath=(//*[@role="option" or self::li or contains(@class,"dropdown-item")][normalize-space()="${option}"])[1]`,
    { insideModal: true, note: `UQC: pick ${option}` });
  await app.sleep(1);
}

/** Leave the open window with Esc (answers Yes when it asks to close). */
async function closeWindow(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click(`${M} #btnYes >> visible=true`, { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1);
}

/** Clean-up: delete the unit `name` from the Unit List when it is listed. */
async function deleteUnit(app: App, name: string): Promise<void> {
  await openUnitList(app);
  await searchList(app, name);
  if (!(await rowCount(app, name))) return;
  await app.click(`xpath=${unitRow(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click(`${M} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
  await app.sleep(2.5);
}

test('Create Unit With Name And UQC → QA Billing General → Unit List → F2 → New Unit Name, UQC BOX-BOX → Save → Data Saved Successfully ! → Listed With BOX-BOX → Modify Unit Keeps BOX-BOX',
  { tag: ['@TC_MSTR_144', '@p2', '@masters', '@unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_144', createsData: true });
  const unit = unitName('QU');
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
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

    let notes: () => Promise<Note[]> = async () => [];
    await test.step('4-7. In "Unit Name" type the new name; click "UQC", type BOX and pick "BOX-BOX"; click "Save" (F10)', async () => {
      await app.fill('#txtUnitName', unit, { insideModal: true, note: `Unit Name ${unit}` });
      await pickUqc(app, 'BOX', 'BOX-BOX');
      if (app.failed) return;
      notes = watchNotes(app);
      await app.click('#btn-Save', { insideModal: true, note: 'Save' });
      if (app.failed) return;
      const saved = await waitNote(app, notes, /Data Saved Successfully/i);
      expect(saved, 'green success toast "Data Saved Successfully !"').toBeTruthy();
      expect(saved!.kind, 'the toast is a success (green) toast').toBe('success');
      // live 24-Dec-2026 (fail_step_23): the Create Unit window closes by itself after the save, and the Esc that followed
      // closed the Unit List too (Dashboard). Esc only while the window is still open; back to the Unit List when it is gone.
      await app.sleep(1.5);
      if (await os.seen(app, 'Create Unit')) await closeWindow(app);
      if (!(await app.page.locator(`${SEARCH} >> visible=true`).count())) await openUnitList(app);
    });

    await test.step('8. Type the new unit name in the list "Search" box', async () => {
      await searchList(app, unit);
      if (app.failed) return;
      expect(await rowCount(app, unit), `${unit} appears in the Unit List`).toBe(1);
      const rowText = (await app.page.locator(`xpath=${unitRow(unit)}`).first().innerText()).replace(/\s+/g, ' ');
      // sheet: the UQC column of the row shows "BOX-BOX" (defect D3 if it is empty)
      expect(rowText, 'UQC column of the row shows "BOX-BOX"').toContain('BOX-BOX');
    });

    await test.step('9. Click "Edit/F3" on the new unit\'s row and look at UQC, then close with Esc', async () => {
      await app.click(`xpath=${unitRow(unit)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${unit}` });
      await app.waitText('Modify Unit');
      await app.sleep(1.5);
      if (app.failed) return;
      expect((await app.page.locator('#txtUnitName').first().inputValue()).trim(), 'Modify Unit is the new unit').toBe(unit);
      expect((await app.page.locator('#addUnit').first().inputValue()).trim(), '"Modify Unit" shows UQC "BOX-BOX" (the UQC is stored)').toBe('BOX-BOX');
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteUnit(app, unit);
      await os.home(app);
    });
  }
});
