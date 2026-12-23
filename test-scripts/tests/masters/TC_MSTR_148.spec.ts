// TC_MSTR_148: Modify a unit (Edit icon, change, Update)   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens / ids: backend/knowledge/e2e_specs/unit-uqc-hsn-rate-masters.md (live 2026-10-09): row "Edit/F3" (Grideditbtn*),
// heading "Modify Unit", #txtUnitName, UQC #addUnit, #btn-Update, toast "Data Updated Successfully !".
// Test data the script makes itself: unit A = QM<ddHHmmss> with UQC BOX-BOX (the sheet's QAUNIT01), renamed to
// B = QN<ddHHmmss> (the sheet's QAUNIT02); deleted at the end.
// Destructive: creates one unit in QA Billing General, modifies it and deletes it again.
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


test('Modify a unit (Edit icon, change, Update) → rename the unit and change UQC to PCS-PIECES → "Data Updated Successfully !", new name listed, old gone, UQC PCS-PIECES kept',
  { tag: ['@TC_MSTR_148', '@p2', '@masters', '@unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_148', createsData: true });
  const a = unitName('QM');
  const b = unitName('QN');
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
      await createUnit(app, a);         // precondition: a user unit exists with UQC BOX-BOX (made now)
    });

    await test.step('2. Open Master > Inventory Master > Unit (the "Unit List" opens, URL /mstr/unit)', async () => {
      await openUnitList(app);
      if (app.failed) return;
      expect(app.page.url(), 'the Unit List is the /mstr/unit screen').toContain('/mstr/unit');
    });

    await test.step('3. Search the unit and click "Edit/F3" on its row (or select it and press F3)', async () => {
      await searchList(app, a);
      await app.click(`xpath=${unitRow(a)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${a}` });
      await app.sleep(1.5);
    });

    await test.step('4. Check the window heading is "Modify Unit"', async () => {
      await app.waitText('Modify Unit');
      if (app.failed) return;
      await expect(app.page.getByText('Modify Unit', { exact: true }).first(), 'the window heading is "Modify Unit"').toBeVisible();
      expect((await app.page.locator('#txtUnitName').first().inputValue()).trim(), 'it is the unit searched').toBe(a);
    });

    await test.step('5-7. Change "Unit Name" to the new name; change "UQC": type PCS and pick "PCS-PIECES"; click "Update"', async () => {
      await app.fill('#txtUnitName', b, { insideModal: true, note: `Unit Name ${b}` });
      await pickUqc(app, 'PCS', 'PCS-PIECES');
      if (app.failed) return;
      const notes = watchNotes(app);
      await app.click('#btn-Update', { insideModal: true, note: 'Update' });
      if (app.failed) return;
      expect(await waitNote(app, notes, /Data Updated Successfully/i), 'toast "Data Updated Successfully !"').toBeTruthy();
      await closeWindow(app);
    });

    await test.step('8. Search the old name, then the new name', async () => {
      await openUnitList(app);
      await searchList(app, a);
      if (app.failed) return;
      expect(await unitCount(app, a), 'the old name is no longer listed').toBe(0);
      await searchList(app, b);
      if (app.failed) return;
      expect(await unitCount(app, b), 'the new name is listed').toBe(1);
    });

    await test.step('9. Open the renamed unit with "Edit/F3" and look at UQC', async () => {
      await app.click(`xpath=${unitRow(b)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${b}` });
      await app.waitText('Modify Unit');
      await app.sleep(1.5);
      if (app.failed) return;
      expect((await app.page.locator('#addUnit').first().inputValue()).trim(), 'Modify Unit of the renamed unit shows UQC "PCS-PIECES"').toBe('PCS-PIECES');
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteUnit(app, b);
      await deleteUnit(app, a);
      await os.home(app);
    });
  }
});
