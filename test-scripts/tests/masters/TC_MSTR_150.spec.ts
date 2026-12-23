// TC_MSTR_150: Delete a unit selected in an item   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens / ids: backend/knowledge/e2e_specs/unit-uqc-hsn-rate-masters.md (live 2026-10-09): "Delete unit used by an item:
// confirmation asked first, then error toast 'ItemAre Available For This Unit.'; unit stays". Create Item as
// lib/testData.ensureItem (live 15-Dec-2026); a new HSN code from the item's lookup (F2 - Create New) as the passed TC_MSTR_009.
// Test data the script makes itself: unit QI<ddHHmmss> (UQC BOX-BOX; the sheet's QAUNIT03), a new HSN code 9xxxxxxx and
// item QA_Unit_Item_<ddHHmmss> with Unit 1st = that unit (the sheet's QA_Unit_Item). Clean-up deletes the item, then the
// unit, then the HSN code.
// Destructive: creates and deletes an item, a unit and an HSN code in QA Billing General.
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

const itemRow = (item: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

/** Master > Inventory Master > Item ("Item List", Alt+I) with `item` searched. */
async function itemList(app: App, item?: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  if (item) {
    await app.fill(SEARCH, item, { note: `Search ${item}` });
    await app.sleep(3);
  }
}

/**
 * Create Item (F2) the way lib/testData.ensureItem does (live 15-Dec-2026): Product, Unit 1st typed and taken with
 * Enter, HSN/SAC typed and taken, a tax category (Space, Enter), Company Others; Save; opening stock question: No.
 * `newHsn`: the code is not in the company yet and is made from the lookup with F2 - Create New (as the passed
 * TC_MSTR_009). `offered`: check that the lookups offer the typed unit and HSN before they are taken.
 * `rates`: M.R.P and Sale Rate to type (#txtmrp, #txtratea). Returns the toasts seen from the Save on.
 */
async function createItem(app: App, o: { item: string; unit: string; hsn: string; newHsn?: string; offered?: boolean; rates?: [number, number] }): Promise<() => Promise<Note[]>> {
  await itemList(app);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', o.item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', o.item, { note: `Product Name ${o.item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of o.unit) await app.press(k);
  await app.sleep(2);
  if (o.offered && !app.failed) {
    await expect(app.page.locator(`xpath=//*[normalize-space()="${o.unit}"][not(self::input)]`).first(),
      `${o.unit} is offered in the "Unit 1st" drop-down`).toBeVisible({ timeout: 8000 });
  }
  await app.press('Enter', { note: `Take ${o.unit}` });
  await app.sleep(1);
  await app.assertValue('#unit', o.unit, { note: `Unit 1st = ${o.unit}` });
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Control+a');
  for (const k of o.hsn) await app.press(k);
  await app.sleep(2);
  if (o.newHsn !== undefined) {
    await app.assertVisible('xpath=//*[normalize-space()="F2 - Create New"]', { note: 'Unknown code: F2 - Create New is offered' });
    await app.press('F2');
    await app.waitText('Create HSN/SAC');
    await app.assertValue('#inphsncode', o.hsn, { note: 'Code carried into Create HSN/SAC' });
    if (o.newHsn) await app.fill('#inphsnname', o.newHsn, { insideModal: true, note: `HSN/SAC Name ${o.newHsn}` });
    await app.click('#btn-Save', { insideModal: true, note: 'Save the HSN code' });
    await app.sleep(3);
  } else {
    if (o.offered && !app.failed) {
      await expect(app.page.locator(`xpath=//*[normalize-space()="${o.hsn}"][not(self::input)]`).first(),
        `HSN ${o.hsn} is offered in the HSN/SAC lookup`).toBeVisible({ timeout: 8000 });
    }
    await app.press('Enter', { note: `Take HSN ${o.hsn}` });
    await app.sleep(1.5);
  }
  await app.assertValue('#hsn', o.hsn, { note: `HSN/SAC = ${o.hsn}` });
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  if (o.rates) {
    await app.fill('#txtmrp', o.rates[0], { note: `M.R.P ${o.rates[0]}` });
    await app.fill('#txtratea', o.rates[1], { note: `Sale Rate ${o.rates[1]}` });
  }
  const notes = watchNotes(app);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save (F10)' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  return notes;
}

/** A column of the item's row in the Item List, by its heading (scrolls the grid right until it is drawn). */
async function itemCell(app: App, item: string, header: RegExp): Promise<string> {
  return String(await app.page.evaluate(async ({ item, src, flags }) => {
    const re = new RegExp(src, flags);
    const v = document.querySelector('.ag-body-viewport, .ag-center-cols-viewport') as HTMLElement | null;
    for (let x = 0; x <= (v ? v.scrollWidth + 600 : 0); x += 500) {
      const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((e) => re.test(((e as HTMLElement).innerText || '').trim()));
      const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => ((r.querySelector('[col-id="Product"]') as HTMLElement | null)?.innerText || '').trim() === item);
      if (h && row) {
        const cell = [...document.querySelectorAll(`[role=row][row-index="${row.getAttribute('row-index')}"] [col-id="${h.getAttribute('col-id')}"]`)].pop() as HTMLElement | undefined;
        if (cell) return cell.innerText.trim();
      }
      if (!v) break;
      v.scrollLeft = x; await new Promise((r) => setTimeout(r, 250));
    }
    return '';
  }, { item, src: header.source, flags: header.flags }).catch(() => ''));
}

/** Clean-up: delete the item from the Item List when it is listed (Delete, Yes). */
async function deleteItem(app: App, item: string): Promise<void> {
  await itemList(app, item);
  if (!(await app.page.locator(`xpath=${itemRow(item)}`).count())) return;
  await app.click(`xpath=${itemRow(item)}`, { note: `Row ${item}` });
  await app.click(`xpath=${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${item}` });
  await app.click(YES, { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}


test('Delete a unit selected in an item → Delete, Yes → red "ItemAre Available For This Unit.", the unit stays listed and the item keeps it',
  { tag: ['@TC_MSTR_150', '@p2', '@masters', '@unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_150', createsData: true });
  const unit = unitName('QI');
  const item = `QA_Unit_Item_${stamp()}`;
  const hsn = freshHsn();
  let notes: () => Promise<Note[]> = async () => [];
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
      // precondition: a user unit exists and an item was saved with "Unit 1st" = that unit (made now)
      await createUnit(app, unit);
      await createItem(app, { item, unit, hsn, newHsn: `QA-HSN-${hsn}` });
    });

    await test.step('2. Open Master > Inventory Master > Unit (the "Unit List" opens, URL /mstr/unit)', async () => {
      await openUnitList(app);
      if (app.failed) return;
      expect(app.page.url(), 'the Unit List is the /mstr/unit screen').toContain('/mstr/unit');
    });

    await test.step('3. Search the unit', async () => {
      await searchList(app, unit);
      if (app.failed) return;
      expect(await unitCount(app, unit), 'the unit is listed').toBe(1);
    });

    await test.step('4. Click "Delete" on its row', async () => {
      await app.click(`xpath=${unitRow(unit)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${unit}` });
    });

    await test.step('5. On "Are you sure you want to delete?" click "Yes"', async () => {
      // QUESTION: the sheet keeps it open whether the app should refuse BEFORE asking (as for predefined units); the
      // expected result written today is "the confirmation is asked first", which is asserted here.
      await app.waitText('Are you sure you want to delete?', { note: 'The confirmation is asked first' });
      notes = watchNotes(app);
      await app.click(YES, { insideModal: true, note: 'Yes' });
      if (app.failed) return;
      const err = await waitNote(app, notes, /Item\s?Are Available For This Unit/i);
      expect(err, 'then a red error toast "ItemAre Available For This Unit."').toBeTruthy();
      expect(err!.kind, 'it is a red error toast').toBe('error');
      expect((await notes()).filter((n) => /Deleted Successfully/i.test(n.text)), 'the unit is not deleted').toEqual([]);
    });

    await test.step('6. Search the unit again', async () => {
      await openUnitList(app);
      await searchList(app, unit);
      if (app.failed) return;
      expect(await unitCount(app, unit), 'the unit is still listed').toBe(1);
      await itemList(app, item);
      if (app.failed) return;
      expect(await itemCell(app, item, /^Unit(\s*1st)?$/i), 'the item still shows the unit').toBe(unit);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteItem(app, item);
      await deleteUnit(app, unit);
      await deleteHsn(app, hsn);
      await os.home(app);
    });
  }
});
