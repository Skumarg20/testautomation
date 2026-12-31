// TC_MSTR_153: GSTR-1 HSN summary shows the wrong UQC (PCS) when billed in strip/box   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Proven steps reused: chemist sale bill as the passed tests/gst/TC_GST_025 (Alt+N, Select Party, Sample Patient, party
// picked again, Select Item, batch window, qty, F10 until Mode Of Payment, SAVE, print window); GSTR-1 > GST Summary >
// HSN Summary (grid col-id "HSN") as the passed tests/gst/TC_CACC_066; Create Item / new HSN from the item lookup as
// lib/testData.ensureItem + TC_MSTR_009; stock bought with lib/testData.buyBatch.
// Company: the sheet's QA Chemist is used as its GST twin QA GST Chemist (GSTR-1 is a GST report; the passed GSTR-1
// specs run there).
// Test data the script makes itself: item QA_Box_Item_<ddHHmmss> whose only unit (Unit 1st) is BOX, with its OWN new HSN
// code 9xxxxxxx so the HSN summary line holds this bill only; 10 boxes bought in batch QB<ddHHmmss> (purchase bill
// QA-DATA-QB<ddHHmmss> from QA_SUPPLIER, made when missing). The bill's party is the sheet's QA_Party_Debtor (standing QA
// party of QA GST Chemist, as lib/invoiceTemplateSteps).
// Clean-up: the sale bill is deleted, then the purchase, the item and its own HSN code (all made by this run; added
// 30-Dec-2026 by tracker agent F2, lib/trackerM8Steps deletePurchase / removeItem).
// The HSN summary columns are found by their heading (UQC / Qty|Quantity). Expected UQC is derived from step 2 (the UQC
// of the BOX unit, e.g. "BOX-BOX" -> code BOX).
// live 30-Dec-2026 (runs/F2_2, F2_5, QA GST Chemist): Edit/F3 of BOX says "Pre-Defined Unit Can't Be Edited!" (no Modify
// Unit), the Unit List row shows UQC BOX-BOX; the HSN/SAC Summary line of the item's HSN shows UQC BOX-BOX, qty 2.00
// (screenshot). The first reads took the cells of the 'Grand Total' line (a second grid under the list, same row-index,
// empty UQC): the cells are now read in the matched row's own grid.
// Destructive: creates an item, an HSN code, a purchase bill and a sale bill (deleted) in QA GST Chemist.
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 564 (Priyanka Dixit, 29-12-2026:
// "System not allow to edit unit from item creation form").
// Written 16-Dec-2026 from the sheet steps; step 2 and the clean-up reworked 30-Dec-2026 by tracker agent F2 after the
// baseline run (Edit/F3 of BOX did not open 'Modify Unit').
// Live status 30-Dec-2026: PASS - runs/F2_5/anuj/TC_MSTR_153-2 (21:28-21:45, QA GST Chemist, login anuj)
//   (artifacts/tracker_2026-12-30/STATUS_F2.md).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { buyBatch } from '../../lib/testData';
import * as m8 from '../../lib/trackerM8Steps';

const COMPANY = 'QA GST Chemist';
const PARTY = 'QA_Party_Debtor';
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


/** The HSN/SAC Summary row of `hsn` as drawn now: 'heading = cell text' for every drawn cell (evidence for the UQC). */
async function rowCells(app: App, hsn: string): Promise<string> {
  return String(await app.page.evaluate((code) => {
    const body = (r: Element) => !r.closest('.ag-floating-bottom, .ag-floating-top, .ag-row-pinned');
    const row = [...document.querySelectorAll('[role=row][row-index]')].filter(body).find((r) => ((r.querySelector('[col-id="HSN"]') as HTMLElement | null)?.innerText || '').trim() === code);
    if (!row) return '';
    const idx = row.getAttribute('row-index');
    const grid = row.closest('.ag-root-wrapper, .ag-root') ?? document;
    const heads = [...grid.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[];
    return [...new Map(heads.map((h) => [h.getAttribute('col-id'), h])).values()].map((h) => {
      const id = h.getAttribute('col-id');
      const c = [...grid.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${id}"]`)].filter(body).pop() as HTMLElement | undefined;
      return `${(h.innerText || '').trim() || id} = ${c ? JSON.stringify((c.innerText || '').trim()) : '(not drawn)'}`;
    }).join(' | ');
  }, hsn).catch(() => ''));
}

/** The HSN/SAC Summary line of `hsn`: the cells under the headings matching uqc / qty ('' when not found). */
async function hsnLine(app: App, hsn: string): Promise<{ found: boolean; uqc: string; qty: string; heads: string[] }> {
  return (await app.page.evaluate(async (code) => {
    const v = document.querySelector('.ag-body-viewport, .ag-center-cols-viewport') as HTMLElement | null;
    const heads = () => [...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[];
    const out = { found: false, uqc: '', qty: '', heads: [] as string[] };
    for (let x = 0; x <= (v ? v.scrollWidth + 600 : 0); x += 500) {
      const row = [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('.ag-floating-bottom, .ag-floating-top, .ag-row-pinned'))
        .find((r) => ((r.querySelector('[col-id="HSN"]') as HTMLElement | null)?.innerText || '').trim() === code);
      if (row) {
        out.found = true;
        const idx = row.getAttribute('row-index');
        const cell = (re: RegExp) => {
          const h = heads().find((e) => re.test((e.innerText || '').trim()));
          // only the body rows: the pinned 'Grand Total' row at the bottom carries the same row-index (live 30-Dec-2026, F2_5)
          // live 30-Dec-2026 (F2_5): the 'Grand Total' line is a second grid under this one, so the cells are looked up in
          // the matched row's own grid only
          const grid = row.closest('.ag-root-wrapper, .ag-root') ?? document;
          const c = h ? [...grid.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${h.getAttribute('col-id')}"]`)]
            .filter((e) => !e.closest('.ag-floating-bottom, .ag-floating-top, .ag-row-pinned')).pop() as HTMLElement | undefined : undefined;
          return c ? c.innerText.trim() : '';
        };
        out.uqc = out.uqc || cell(/UQC/i);
        out.qty = out.qty || cell(/^(Total\s*)?(Qty|Quantity)/i);
        out.heads = [...new Set([...out.heads, ...heads().map((e) => (e.innerText || '').trim())])];
        if (out.uqc && out.qty) break;
      }
      if (!v) break;
      v.scrollLeft = x; await new Promise((r) => setTimeout(r, 300));
    }
    return out;
  }, hsn).catch(() => ({ found: false, uqc: '', qty: '', heads: [] as string[] })));
}

test('GSTR-1 HSN summary shows the wrong UQC (PCS) when billed in strip/box → bill 2 BOX of an item → GSTR-1 HSN/SAC Summary line shows the BOX UQC, not PCS, quantity 2',
  { tag: ['@TC_MSTR_153', '@p2', '@masters', '@unit', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_153', createsData: true });
  const s = stamp();
  const item = `QA_Box_Item_${s}`;
  const hsn = freshHsn();
  const batch = `QB${s}`;
  let uqc = '';
  let billNo = '';
  let itemMade = false;
  let bought = false;
  try {
    await test.step('1. Log in and open QA Chemist', async () => {
      await app.useCompany(COMPANY);
      // precondition: an item whose billing unit is BOX (not PCS), with stock (made now)
      await createItem(app, { item, unit: 'BOX', hsn, newHsn: `QA-HSN-${hsn}` });
      itemMade = !app.failed;
      await buyBatch(app, { item, batch, mmyy: '1228', qty: 10, supplier: 'QA_SUPPLIER' });
      bought = !app.failed;
    });

    await test.step('2. Open Master > Inventory Master > Unit, open STRIP / BOX with "Edit/F3" and note its UQC; press Esc', async () => {
      await openUnitList(app);
      await searchList(app, 'BOX');
      if (app.failed) return;
      // the Unit List shows the UQC of each unit in its 'UQC' column (live 30-Dec-2026: BOX -> BOX-BOX)
      const listUqc = (await app.page.locator(`xpath=(${unitRow('BOX')}//div[@col-id][normalize-space()!="BOX"][contains(normalize-space(),"-")])[1]`)
        .innerText().catch(() => '')).trim();
      const notes = watchNotes(app);
      await app.click(`xpath=${unitRow('BOX')}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit/F3 BOX' });
      // live 30-Dec-2026 (runs/base): Edit/F3 of the standard unit BOX did not open 'Modify Unit' within 60 s (tracker
      // remark: "System not allow to edit unit"); then the UQC is noted from the list row, as the sheet only needs it noted
      const opened = await os.seen(app, 'Modify Unit') || await app.page.getByText('Modify Unit').first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
      if (opened) {
        await app.sleep(1.5);
        uqc = (await app.page.locator('#addUnit').first().inputValue().catch(() => '')).trim();
        await closeWindow(app);
      } else {
        const said = (await notes()).map((n) => n.text).join(' | ');
        await app.note(`Edit/F3 of BOX did not open 'Modify Unit' in 8 s (messages: ${said || '(none)'}; windows: ${(await windowsText(app)) || '(none)'}); UQC taken from the Unit List row`);
        await app.screenshot('TC_MSTR_153_unit_edit');
        uqc = listUqc;
        await app.press('Escape', { optional: true, ifText: 'Modify Unit' });
      }
      await app.note(`UQC of unit BOX: "${uqc}" (Unit List row: "${listUqc}")`);
      expect(uqc, 'the unit BOX has a UQC').not.toBe('');
    });

    await test.step('3. Open Sale > Bill and pick party QA_Party_Debtor', async () => {
      await os.home(app);
      await app.ensureSetting('M.R Required In Sale? = No');   // as TC_GST_025: the bill is saved without an M.R. (put back after)
      await app.press('Alt+n', { note: 'Sale > Bill (Alt+N)' });
      await app.waitText('Select Party');
      await app.sleep(2);
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', PARTY, { insideModal: true, note: `Search ${PARTY}` });
      await app.sleep(2.5);
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true, note: `Pick ${PARTY}` });
      await app.press('Enter');
      await app.sleep(3);
      // chemist bill: a patient is needed, and the patient switches the party, so the party is picked again (TC_GST_025)
      await app.click('[formcontrolname="PatientName"]');
      await app.press('Space');
      await app.waitText('PATIENT LIST');
      await app.clickText('Sample Patient', { insideModal: true });
      await app.sleep(2);
      await app.click('[formcontrolname="ledgerName"]', { note: 'Pick the party again' });
      await app.press('Space');
      await app.waitText('Select Party');
      await app.sleep(1);
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', PARTY, { insideModal: true });
      await app.sleep(2.5);
      await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true });
      await app.press('Enter');
      await app.sleep(3);
      await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party is ${PARTY}` });
    });

    await test.step('4. Add the item, Qty 2 (in strips / boxes), and save (F10 / End)', async () => {
      await app.waitText('Select Item');
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${item}"]`);
      await app.press('Enter', { note: `Take ${item}` });
      await app.waitText('Closing Qty.', { note: 'Batch window' });
      await app.sleep(1);
      await app.press('Enter', { note: `Take batch ${batch}` });
      await app.assertVisible('#txt-unitToEnteredValue-0');
      await app.sleep(1);
      await app.press('2', { note: 'Qty 2 (boxes)' });
      await app.press('Enter');
      await app.assertVisible('#txt-salePurchaseRate-0');
      await app.sleep(1);
      await app.press('Enter', { note: 'Keep the rate' });
      await app.sleep(2);
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
      await app.pressUntil('F10', 'This is the total amount you need to collect');
      await app.clickText('SAVE', { insideModal: true, note: 'SAVE in Mode Of Payment (credit)' });
      await app.waitText('Select Format', { note: 'Print window = bill saved' });
      await os.home(app);
    });

    await test.step('5. Open Report > Statutory Report tab > "GSTR-1" (or route /report/gst/gstr1) for the bill\'s month', async () => {
      await app.press('Alt+I', { note: 'Item List (a screen with the side menu)' });
      await app.waitText('Item List');
      await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report' });
      await app.clickText('Statutory Report');
      await app.clickText('GSTR-1', { exact: true });
      await app.waitText('B2B Invoices');
      // the bill is today's: the period is today (inside the bill's month), as TC_CACC_066
      await app.press('Alt+D');
      await app.waitText('Date Filter');
      await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
      await app.fill('input#toDateFilter', '{today}', { insideModal: true });
      await app.click('#btn-Ok', { insideModal: true });
      await app.sleep(3);
    });

    await test.step('6. Open the "HSN/SAC Summary" row and find the item\'s HSN line', async () => {
      await app.click('xpath=//button[normalize-space()="GST Summary"]');
      await app.waitText('HSN Summary');
      await app.clickText('HSN Summary', { insideModal: true });
      await app.waitText('HSN/SAC Summary');
      await app.sleep(2);
      if (app.failed) return;
      // evidence first, before the grid is scrolled: the screen as it opens (HSN | Description | UQC | ... visible)
      await app.screenshot('TC_MSTR_153_hsn_summary');
      const cells = await rowCells(app, hsn);
      await app.note(`HSN ${hsn} row as drawn (heading = cell): ${cells || '(row not drawn)'}`);
      const line = await hsnLine(app, hsn);
      await app.note(`HSN ${hsn} line: UQC "${line.uqc}", qty "${line.qty}" (columns: ${line.heads.join(' | ')})`);
      await app.page.evaluate(() => { const v = document.querySelector('.ag-body-viewport, .ag-center-cols-viewport') as HTMLElement | null; if (v) v.scrollLeft = 0; }).catch(() => undefined);
      expect(line.found, `the item's HSN line ${hsn} is in the HSN/SAC Summary`).toBe(true);
      // If it shows PCS for a strip / box item: regression of the known support issue
      expect(line.uqc, 'the HSN summary line does NOT show "PCS"').not.toMatch(/^PCS/i);
      expect(line.uqc.toUpperCase(), `the HSN summary line shows the UQC of the item's unit (BOX: ${uqc})`).toMatch(new RegExp(`^${uqc.split('-')[0].toUpperCase()}\\b`));
      expect(os.num(line.qty), 'quantity matches the billed quantity (2)').toBe(2);
    });
  } finally {
    await app.cleanup(async () => {
      await m8.leaveItemForm(app);
      await os.home(app);
      if (billNo) await os.deleteBill(app, billNo);
      // own test data (30-Dec-2026, tracker agent F2): the purchase, then the item, then its own HSN code
      if (bought) await m8.deletePurchase(app, `QA-DATA-${batch}`.slice(0, 16));
      if (itemMade) await m8.removeItem(app, item);
      if (itemMade) await deleteHsn(app, hsn);
      await os.home(app);
    });
  }
});
