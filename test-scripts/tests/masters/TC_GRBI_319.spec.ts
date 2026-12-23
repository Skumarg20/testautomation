// TC_GRBI_319: Clone of a scheme saves as a new scheme and keeps the original   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW scheme QA_Salt5+1_319_<time> (for 'Salt 5+1'): an Item - Free/Discount scheme on QA_Item_GST12 (Basis '>=' From 5, Unit PCS, Free Same Item, Free 1, today .. today+30); its clone '<name> Copy'.
// Data notes: company QA Grocery (the case's YAML use_company / the sheet); Sales Promotions = Yes is set (No in the QA baseline; the fixture puts it back).
// Destructive: yes: creates the scheme and its clone; the clean-up deletes both.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';
import { ensureItem } from '../../lib/testData';
// ---------------------------------------------------------------- Sales Promotions (scheme master) steps
// Verified live (artifacts/verify/cases/TC_SALE_097.yaml, TC_SALE_039.yaml, TC_GARM_081.yaml, 19-Nov-2026; masters/TC_GRBI_295
// passed): side-menu search 'Master / Sales Promotions' -> 'Scheme Management'; F2 -> 'Create Scheme'; #txtSchemeName,
// #ddlSchemeType, #ddlSelectionCriteria; applicability cells (fromdate, #txt-fromdate-0, #txt-todate-0, Enter, Enter,
// #drp-days-0); 'Go to Grid' -> 'Scheme Item-Wise' item list (tick + Ok); #drp-basis-0, #txt-fromquantity-0,
// #txt-toquantity-0, #drp-unit-0, #drp-offertype-0 (cell col-id offertype), #txt-freequantity-0 (the offer value); the
// list row's delete button (class del) + 'Are you sure you want to delete the selected Record?' + #btnYes; the
// 'Esc Close' button + #btnYes.
// TODO live (never recorded): the Save button of Create Scheme (the sheet says 'Click Save'; the verified flow saved
// with F10), the list search box, the warning box of a refused save (read from the toasts and any open window), the
// other col-ids of the detail grid (taken as basis / fromquantity / toquantity / unit / freequantity from the editor ids).

const SAVE = 'xpath=//button[contains(normalize-space(.),"Save") or contains(normalize-space(.),"Update")][not(contains(normalize-space(.),"Parameter"))]';
const ESC_CLOSE = 'xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]';
const GO_TO_GRID = 'xpath=//button[normalize-space()="Go to Grid"]';
const PICK_OK = 'xpath=//ngb-modal-window//button[normalize-space()="Ok"]';
const PICK_SEARCH = 'xpath=//ngb-modal-window//input[contains(@placeholder,"Search") or @id="SearchBox" or @id="searchItems"]';
const NEXT_LINE_CLOSE = 'xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]';
const WARN_OK = 'xpath=//ngb-modal-window[not(.//*[contains(normalize-space(),"Item-Wise")])]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]';
const YES = 'ngb-modal-window #btnYes >> visible=true';
const LIST_SEARCH = 'xpath=//input[contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)][not(@placeholder="Type to search")]';
const STATUS = 'xpath=//select[option[normalize-space()="Active"]][not(ancestor::ngb-modal-window)]';
const schemeRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;
const cellX = (col: string) => `(//div[@row-index="0"]//div[@col-id="${col}"])[last()]`;
const BLANK = /^(|select.*|--.*)$/i;

/** Master > Sales Promotions by the side-menu search (masters/TC_GRBI_295, passed). */
async function openSchemes(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true, note: 'Master > Sales Promotions' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

/** Create/F2 on the scheme list: the Create Scheme screen. */
async function newScheme(app: App): Promise<void> {
  await app.press('F2', { note: 'Create/F2: new scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2);
}

/** Scheme Name (none when `name` is ''), Scheme Type and, when given, Selection Criteria. */
async function header(app: App, name: string, type: string, criteria?: string): Promise<void> {
  if (name) await app.fill('#txtSchemeName', name, { note: `Scheme Name ${name}` });
  await app.select('#ddlSchemeType', type, { note: `Scheme Type ${type}` });
  await app.sleep(1.5);
  if (criteria) await app.select('#ddlSelectionCriteria', criteria, { note: `Selection Criteria ${criteria}` });
  await app.sleep(1);
}

/** Applicability row: From Date today, To Date `to`, From Time 12:00 am, To Time 11:59 pm (Enter), Days All. */
async function applicability(app: App, to = '{today}'): Promise<void> {
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Applicability: From Date' });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Second click starts editing' });
  await app.assertVisible('#txt-fromdate-0');
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true, note: 'From Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.fill('#txt-todate-0', to, { insideModal: true, note: `To Date ${to}` });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'From Time 12:00 am (00:00)' });
  await app.sleep(1);
  await app.press('Enter', { note: 'To Time 11:59 pm (23:59)' });
  await app.sleep(1);
  await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  await app.press('Enter');
  await app.sleep(1);
}

/** In the open pick window ('Scheme Item-Wise' for Item): tick `name`, Ok. */
async function pickInWindow(app: App, name: string): Promise<void> {
  await app.fill(PICK_SEARCH, name, { insideModal: true, optional: true, note: `Search ${name} in the pick window (when it has a search box)` });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${name}"]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`,
    { insideModal: true, note: `Tick ${name}` });
  await app.click(PICK_OK, { insideModal: true });
  await app.sleep(2);
}

/** Go to Grid with Selection Criteria Item: the 'Scheme Item-Wise' list opens; tick `item`, Ok: row 1 has the item. */
async function gridItem(app: App, item: string): Promise<void> {
  await app.click(GO_TO_GRID, { note: 'Go to Grid (item list opens)' });
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1);
  await pickInWindow(app, item);
  await app.assertVisible(`xpath=//div[@row-index="0"][contains(normalize-space(.),"${item}")]`, { note: `Row 1 is ${item}` });
}

/** The editor of a detail-grid cell of row 1 is there only while the cell is edited: open it when it is not there. */
async function openCell(app: App, col: string, box: string): Promise<void> {
  if (app.failed) return;
  if (await app.page.locator(`${box}:visible`).count()) return;
  await app.dblclick(`xpath=${cellX(col)}`, { note: `Open the ${col} cell of row 1` });
  await app.sleep(1);
}

/** Type `value` in the text cell `col` of row 1 (#txt-<col>-0) and Enter. */
async function cellText(app: App, col: string, value: string | number, note?: string): Promise<void> {
  const box = `#txt-${col}-0`;
  await openCell(app, col, box);
  await app.press('Control+a', { target: box });
  await app.fill(box, String(value), { insideModal: true, note: note ?? `${col} ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1);
}

/** Options of a select box (text, trimmed). */
async function optionsOf(app: App, box: string): Promise<string[]> {
  if (app.failed) return [];
  return app.page.locator(`${box}:visible`).first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => (o.text || '').trim())).catch(() => [] as string[]);
}

/** Choose `want` (a label, or the first option matching a pattern) in the select cell `col` of row 1 (#drp-<col>-0). */
async function cellPick(app: App, col: string, want: string | RegExp, note?: string): Promise<void> {
  const box = `#drp-${col}-0`;
  await openCell(app, col, box);
  let label = typeof want === 'string' ? want : '';
  if (typeof want !== 'string') label = (await optionsOf(app, box)).find((o) => want.test(o)) ?? want.source;
  await app.select(box, label, { note: note ?? `${col}: ${label}` });
  await app.press('Enter');
  await app.sleep(1);
}

/** What row 1 shows in column `col` (trimmed). */
async function cellShown(app: App, col: string): Promise<string> {
  if (app.failed) return '';
  return ((await app.page.locator(`xpath=${cellX(col)}`).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

/** col-id of the grid column whose heading matches `head` (the last grid on the screen that has one). */
async function colByHead(app: App, head: RegExp): Promise<string> {
  if (app.failed) return '';
  const id = await app.page.evaluate(([src, flags]) => {
    const re = new RegExp(src, flags);
    const hs = [...document.querySelectorAll('.ag-header-cell[col-id]')]
      .filter((h) => re.test(((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()));
    return hs.length ? hs[hs.length - 1].getAttribute('col-id') || '' : '';
  }, [head.source, head.flags] as const).catch(() => '');
  expect(id, `the grid has a column headed ${head}`).toBeTruthy();
  return id;
}

/** Close the item window that opens for the next line (verified flow), when it is open. */
async function closeNextLine(app: App): Promise<void> {
  await app.click(NEXT_LINE_CLOSE, { insideModal: true, optional: true, note: 'Close the item window that opens for the next line' });
  await app.sleep(1);
}

/** Every message the app showed since page time `t0`: toasts and the text of open windows. */
async function saidSince(app: App, t0: number): Promise<string> {
  if (app.failed) return '';
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t);
  // open windows, but not the scheme screen itself (in case it is drawn as a window)
  const boxes = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]))
    .filter((b) => !/Selection Criteria/i.test(b));
  const text = [...toasts, ...boxes].join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`The app said: ${text || '(nothing)'}`);
  return text;
}

/** Click Save and return what the app said. */
async function saveAndRead(app: App, note = 'Save'): Promise<string> {
  if (app.failed) return '';
  const t0 = await pageNow(app.page);
  await app.click(SAVE, { note });
  await app.sleep(3);
  return saidSince(app, t0);
}

/** OK on a warning box, when one is open. */
async function okWarning(app: App): Promise<void> {
  await app.click(WARN_OK, { insideModal: true, optional: true, note: 'OK on the warning (when it is a box)' });
  await app.sleep(1);
}

/** Esc Close on the scheme screen without saving (Yes to the close question). */
async function leaveScheme(app: App): Promise<void> {
  await okWarning(app);
  await closeNextLine(app);
  await app.click(ESC_CLOSE, { insideModal: true, note: 'Esc: close without saving' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Choose the list's status filter option matching `re` (Active / Inactive). */
async function pickStatus(app: App, re: RegExp): Promise<void> {
  const label = (await optionsOf(app, STATUS)).find((o) => re.test(o)) ?? re.source;
  await app.select(STATUS, label, { note: `Status filter ${label}` });
  await app.sleep(2.5);
}

/** Search the open scheme list for `name`: how many rows show exactly that name. */
async function searchList(app: App, name: string): Promise<number> {
  await app.fill(LIST_SEARCH, name, { note: `Search ${name || '(cleared)'}` });
  await app.sleep(2.5);
  if (app.failed) return -1;
  return name ? app.page.locator(`xpath=${schemeRow(name)}`).count() : 0;
}

/** Sales Promotions list (default status filter), search `name`: rows with exactly that name. */
async function listed(app: App, name: string): Promise<number> {
  await openSchemes(app);
  return searchList(app, name);
}

/** Delete every list row named `name` (row delete button, verified in TC_SALE_097); for clean-up. */
async function deleteScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  for (let i = 0; i < 2; i++) {
    await app.fill(LIST_SEARCH, name, { optional: true });
    await app.sleep(2);
    if (!(await app.page.locator(`xpath=${schemeRow(name)}`).count().catch(() => 0))) break;
    await app.click(`xpath=${schemeRow(name)}//button[contains(@class,"del")]`, { optional: true, note: `Delete ${name}` });
    await app.click(YES, { optional: true, insideModal: true });
    await app.sleep(2);
  }
  await os.home(app);
}

/** A saved Item - Free/Discount scheme: `item` Basis '>=' From 5, Unit PCS, Free Same Item, Free 1, today .. `to`. */
async function createScheme(app: App, name: string, item: string, to = '{today+30}'): Promise<void> {
  await openSchemes(app);
  await newScheme(app);
  await header(app, name, 'Item - Free/Discount', 'Item');
  await applicability(app, to);
  await gridItem(app, item);
  await cellPick(app, 'basis', '>=');
  await cellText(app, 'fromquantity', 5);
  await cellPick(app, 'unit', 'PCS');
  await cellPick(app, 'offertype', 'Free Same Item');
  await cellText(app, 'freequantity', 1, 'Free 1');
  await closeNextLine(app);
  const said = await saveAndRead(app, `Save the test scheme ${name}`);
  if (!app.failed) expect(said, `test data: scheme ${name} is saved`).toMatch(/Record saved successfully/i);
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

const COMPANY = 'QA Grocery';
const ITEM = 'QA_Item_GST12';


// TODO live: the list's Edit / Clone / Activate-Deactivate controls and the status filter were never recorded; they are found
// by id/class/title words (schememanagement.component.ts per the KB), as in masters/TC_CMAS_170.
const actionX = (name: string, word: string) => `xpath=(${schemeRow(name)}//*[self::button or self::a or self::span or self::i or self::input or self::label]`
  + `[contains(translate(@title,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"${word}") or contains(translate(@class,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"${word}")`
  + ` or contains(translate(@id,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz"),"${word}")])[1]`;
const EDIT = (name: string) => `xpath=${schemeRow(name)}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit")]`;
const TOGGLE = (name: string) => `xpath=(${schemeRow(name)}//*[self::button or self::a or self::span or self::i or self::input or self::label]`
  + '[contains(translate(@title,"ACTIVE","active"),"activ") or contains(translate(@class,"ACTIVE","active"),"activ")'
  + ' or contains(@class,"toggle") or contains(@class,"switch")])[1]';

/** Open scheme `name` from the list with Action > Edit. */
async function editScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  const n = await searchList(app, name);
  if (!app.failed) expect(n, `${name} is in the list`).toBe(1);
  await app.click(`xpath=${schemeRow(name)}`, { note: `Row ${name}` });
  await app.click(EDIT(name), { note: 'Action > Edit' });
  await app.sleep(3);
  await app.assertValue('#txtSchemeName', name, { note: `${name} is open` });
}

/** Action > Activate / Deactivate toggle of the row + confirm; returns what the app said. */
async function toggleScheme(app: App, name: string, what: string): Promise<string> {
  if (app.failed) return '';
  const t0 = await pageNow(app.page);
  await app.click(`xpath=${schemeRow(name)}`, { note: `Row ${name}` });
  await app.click(TOGGLE(name), { note: `Action > ${what}` });
  await app.sleep(1.5);
  await app.click(YES, { insideModal: true, note: 'Confirm: Yes' });
  await app.sleep(3);
  return saidSince(app, t0);
}
test('Clone of a scheme saves as a new scheme and keeps the original',
  { tag: ['@TC_GRBI_319', '@p3', '@masters', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_319', createsData: true });
  const sch = os.freshName('QA_Salt5+1_319');
  const copy = `${sch} Copy`;
  try {
    await test.step('Precondition: company QA Grocery; Sales Promotions = Yes; test data: scheme QA_Salt5+1_319', async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Sales Promotions = Yes');   // No in the QA baseline: the fixture puts it back
      await ensureItem(app, ITEM);
      await createScheme(app, sch, ITEM);
    });
    await test.step('1. Log in and open QA Grocery', async () => {
      await app.useCompany(COMPANY);
    });
    await test.step('2. Open Master > Sales Promotions', async () => {
      await openSchemes(app);
    });
    await test.step('3. In the \'Salt 5+1\' row open the Action menu and click Clone', async () => {
      const n = await searchList(app, sch);
      if (!app.failed) expect(n, `${sch} is in the list`).toBe(1);
      await app.click(`xpath=${schemeRow(sch)}`, { note: `Row ${sch}` });
      await app.click(actionX(sch, 'clone'), { note: 'Action > Clone' });
      await app.sleep(3);
      await app.assertVisible('#txtSchemeName', { note: 'the copied scheme is open' });
    });
    await test.step('4. Scheme Name: change to \'Salt 5+1 Copy\'', async () => {
      await app.fill('#txtSchemeName', copy, { note: `Scheme Name ${copy}` });
    });
    await test.step('5. Leave the rest as copied', async () => {
      const free = await cellShown(app, 'freequantity');
      await app.note(`Copied row: Free '${free}'`);
    });
    await test.step('6. Click Save and note the message', async () => {
      const said = await saveAndRead(app);
      await app.note(`Clone save said: '${said}'`);
      if (!app.failed) expect(said, 'a success message is shown').toMatch(/success/i);
    });
    await test.step('7. Search \'Salt\' in the list', async () => {
      await openSchemes(app);
      const n = await searchList(app, sch);
      const nCopy = app.failed ? -1 : await app.page.locator(`xpath=${schemeRow(copy)}`).count();
      if (!app.failed) {
        expect(n, `the list shows ${sch}`).toBe(1);
        expect(nCopy, `the list shows ${copy}`).toBe(1);
      }
      // Opening 'Salt 5+1' shows its original values (unchanged)
      await editScheme(app, sch);
      const row = { basis: await cellShown(app, 'basis'), from: await cellShown(app, 'fromquantity'), unit: await cellShown(app, 'unit'),
        offer: await cellShown(app, 'offertype'), free: await cellShown(app, 'freequantity') };
      await app.note(`${sch} after the clone: ${JSON.stringify(row)}`);
      if (!app.failed) {
        expect(row.basis, 'original Basis >=').toBe('>=');
        expect(os.num(row.from), 'original From Qty 5').toBe(5);
        expect(row.unit, 'original Unit PCS').toBe('PCS');
        expect(row.offer, 'original Offer Type Free Same Item').toBe('Free Same Item');
        expect(os.num(row.free), 'original Free 1').toBe(1);
      }
      await leaveScheme(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteScheme(app, sch);
      await deleteScheme(app, copy);
    });
  }
});
