// TC_CPUR_197: Minimum Stock report lists items whose stock is below their minimum   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word, and the expected results).
// Test data the script makes itself (company QA Billing General, as the sheet): two NEW items QA_MinA_CPUR197_<time>
// (item A) and QA_MinB_CPUR197_<time> (item B), both with Min. Quantity 10 (Modify Item > Advance Info > Quantity), and
// one purchase bill from a NEW supplier QA_Sup_CPUR197_<time> with 3 of A and 30 of B: A is 3 (below 10), B is 30.
// Data notes: the admin login has the 'Minimum Stock' power (precondition, not changed here).
// QUESTION: the report's columns are not documented (sheet: UNVERIFIED); item A's row is checked by its stock 3. "Proper
// names" (MBC-18845, wrong column names) is checked as: every heading is a caption, not an internal field name
// (no camelCase word, no underscore).
// Destructive: saves one purchase bill and two items (bill and items deleted at the end) and a supplier.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ors from '../../lib/outstandingReportSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';
import { pickOrCreateSupplier } from '../../lib/testData';
import { dmy, today } from '../../lib/render';
void fs; void omore; void pickOrCreateSupplier;

// ------------------------------------------------------------------------------------------------ report helpers (local)
const pause = (app: App, ms: number) => app.page.waitForTimeout(ms);
const pad2 = (n: number) => String(n).padStart(2, '0');
/** dd-mm-yyyy of today + `days` (the app's date format). */
const day = (days = 0) => dmy(today(days));
/** dd-mm-yyyy of the 1st of this month. */
const monthStart = () => { const d = today(); return dmy(new Date(d.getFullYear(), d.getMonth(), 1)); };
/** Month name of today as the register shows it ('December'). */
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const thisMonth = () => MONTH_NAMES[today().getMonth()];
void pad2; void day; void monthStart; void thisMonth;

/** Is `text` on the screen within `ms`? */
async function waitSeen(app: App, text: string, ms: number): Promise<boolean> {
  if (app.failed) return false;
  for (let t = 0; t < ms; t += 250) {
    if (await os.seen(app, text)) return true;
    await pause(app, 250);
  }
  return os.seen(app, text);
}

/**
 * "Click Report (left menu): the Combined Report window opens; click the `tab` tab; click `entry`". The side menu's
 * Reports link and the tab are clicked as in reports/TC_CPUR_207 and TC_CACC_031 (passed live). When the entry is not
 * drawn in the tab (it sits in a folded group) it is opened from the side-menu search, as dashboard/TC_DASH_012
 * (passed) opens 'Sales - Register(All)'.
 */
async function openReport(app: App, tab: string, entry: string | string[], search?: string): Promise<void> {
  const names = Array.isArray(entry) ? entry : [entry];
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (a screen with the side menu)' });
  await app.waitText('Item List');
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Side menu: Report (the Combined Report window opens)' });
  await app.sleep(2);
  await app.clickText(tab, { note: `'${tab}' tab` });
  await app.sleep(1.5);
  let hit = '';
  for (const n of names) {
    if (!hit && !app.failed && await app.page.getByText(n, { exact: true }).first().isVisible().catch(() => false)) hit = n;
  }
  if (hit) {
    await app.clickText(hit, { note: hit });
  } else {
    await app.note(`${JSON.stringify(names)} not drawn in the ${tab} tab: opened from the side-menu search`);
    await os.home(app);
    await app.hover('#lft-dropdown', { note: 'Side menu' });
    await app.sleep(1);
    await app.fill('input[placeholder="Type to search"]', search ?? names[0], { insideModal: true, note: `Menu search: ${search ?? names[0]}` });
    await app.sleep(2);
    const any = names.map((n) => `contains(normalize-space(),"${n}")`).join(' or ');
    await app.click(`xpath=(//p[${any}])[1]`, { insideModal: true, note: names.join(' / ') });
  }
  await app.sleep(4);
}

/** Is the entry offered in the `tab` tab of the Combined Report window? (The window is left open.) */
async function entryInTab(app: App, tab: string, entries: string[]): Promise<string[]> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (a screen with the side menu)' });
  await app.waitText('Item List');
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Side menu: Report (the Combined Report window opens)' });
  await app.sleep(2);
  await app.clickText(tab, { note: `'${tab}' tab` });
  await app.sleep(2);
  bc.guard(app);
  // every group of the tab is unfolded first, so an entry in a folded group is seen too (QUESTION: the tab's group
  // headers have not been recorded; a header is anything with a caret / dropdown class in the window)
  await app.page.evaluate(() => document.querySelectorAll('ngb-modal-window .dropdown-toggle[aria-expanded="false"], ngb-modal-window [class*="collapsed"]')
    .forEach((e) => (e as HTMLElement).click())).catch(() => undefined);
  await app.sleep(1);
  const found: string[] = [];
  for (const e of entries) if (await app.page.getByText(e, { exact: false }).first().isVisible().catch(() => false)) found.push(e);
  await app.note(`${tab} tab: offered ${JSON.stringify(found)} of ${JSON.stringify(entries)}`);
  await app.screenshot(`entries_${tab.replace(/\W+/g, '_')}`);
  return found;
}

/** Date filter (Alt+D -> 'Date Filter', #fromDateFilter / #toDateFilter, #btn-Ok: reports/TC_CPUR_207, passed). */
async function dateFilter(app: App, from: string, to: string, key = 'Alt+d'): Promise<void> {
  await app.press(key, { note: `Date (${key})` });
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', from, { insideModal: true, fixedDate: true, note: `From ${from}` });
  await app.fill('input#toDateFilter', to, { insideModal: true, fixedDate: true, note: `To ${to}` });
  await app.click('#btn-Ok', { insideModal: true, note: 'Ok' });
  await app.sleep(4);
}

/**
 * A company / agency list window ('Select Agency'): tick 'All' and click Ok. QUESTION: the 'All' tick of this window
 * has not been recorded: a row or label 'All' is clicked, else the grid's header select-all box.
 */
async function tickAllOk(app: App, title = 'Select Agency', ifAsked = false): Promise<void> {
  if (!(await waitSeen(app, title, 6000))) {
    if (ifAsked) { await app.note(`no '${title}' window: nothing to tick`); return; }
    await app.waitText(title);
  }
  await app.sleep(1.5);
  const all = 'xpath=(//ngb-modal-window//*[normalize-space(text())="All"])[1]';
  if (!app.failed && await app.page.locator(all).isVisible().catch(() => false)) await app.click(all, { insideModal: true, note: "Tick 'All'" });
  else await app.click('xpath=(//ngb-modal-window//div[contains(@class,"ag-header")]//*[contains(@class,"ag-checkbox-input") or @type="checkbox"])[1]', { insideModal: true, note: "Tick all (header box)" });
  await app.sleep(1);
  await bc.pickerOk(app);
}

/** Rows of the report grid that have a cell with exactly `text` (or, with `part`, a cell containing it). */
function rowsWith(g: ors.Grid, text: string, part = false): ors.GridRow[] {
  return g.rows.filter((r) => Object.entries(r).some(([k, v]) => k.startsWith('col:') && (part ? v.includes(text) : v.trim() === text)));
}
/** A column of a row by its header (case-insensitive regex on the header text); '' when there is none. */
function cellBy(r: ors.GridRow | undefined, head: RegExp): string {
  if (!r) return '';
  const k = Object.keys(r).find((h) => !h.startsWith('col:') && head.test(h));
  return k ? r[k] : '';
}
/** Does the row have a cell equal to the number `n` (any column)? */
function hasNumber(r: ors.GridRow | undefined, n: number): boolean {
  return !!r && Object.entries(r).some(([k, v]) => k.startsWith('col:') && /\d/.test(v) && Math.abs(os.num(v) - n) < 0.005 && !/[a-z]{3,}/i.test(v));
}

/** Read the report grid (ors.readGrid) and log it. */
async function grid(app: App, shot?: string): Promise<ors.Grid> {
  bc.guard(app);
  const g = await ors.readGrid(app);
  await app.note(`grid heads ${JSON.stringify(g.heads)}; ${g.rows.length} rows: ${JSON.stringify(g.rows.slice(0, 12)).slice(0, 1500)}`);
  if (shot) await app.screenshot(shot);
  return g;
}

/** Search box of the report: type `text` (QUESTION: the report's search box is taken to be #SearchBox / 'Search...'). */
async function searchReport(app: App, text: string, optional = false): Promise<void> {
  await app.fill('xpath=(//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(ancestor::ngb-modal-window) and not(@id="controlRoomSearchField")])[1]', text, { optional, note: `Search ${text}` });
  await app.sleep(2.5);
}

/** Report toolbar icon by its tooltip / title (QUESTION: the toolbar icons have not been recorded). */
const ICON = (name: string) => `xpath=(//*[(@title="${name}" or @ngbtooltip="${name}" or @mattooltip="${name}" or @aria-label="${name}" or normalize-space(text())="${name}") and not(ancestor::ngb-modal-window)])[1]`;
/** Three-line menu of the report and one of its entries (QUESTION: the menu button has not been recorded). */
const MENU_BTN = 'xpath=(//*[(contains(@class,"fa-bars") or contains(@class,"hamburger") or contains(@class,"menu-icon") or @title="Menu" or @ngbtooltip="Menu")][not(ancestor::ngb-modal-window)])[1]';
const MENU_ENTRY = (name: string) => `xpath=(//*[(self::a or self::button or self::li or self::span or self::p) and normalize-space()="${name}"][not(ancestor::ngb-modal-window)])[last()]`;

async function reportMenu(app: App, entry: string): Promise<void> {
  await app.click(MENU_BTN, { note: 'Three-line menu' });
  await app.sleep(1.2);
  await app.click(MENU_ENTRY(entry), { note: `Menu > ${entry}` });
  await app.sleep(1.5);
}

/** Menu > Export (> Excel / PDF when Export opens a list): the file is saved; returns its path. */
async function exportFile(app: App, kind: 'Excel' | 'PDF' = 'Excel'): Promise<string> {
  bc.guard(app);
  const dl = app.page.waitForEvent('download', { timeout: 90000 });
  await reportMenu(app, 'Export');
  await app.click(MENU_ENTRY(kind), { optional: kind === 'Excel', note: `${kind} (when Export opens a list)` });
  const d = await dl;
  const dir = path.join(app.outDir, 'downloads');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}_${d.suggestedFilename()}`);
  await d.saveAs(file);
  await app.note(`Export saved ${file}`);
  return file;
}
const exportExcel = (app: App) => exportFile(app, 'Excel');

/** Menu > Print: what opened (a new tab's address, or the text of a print / preview window). */
async function printOpened(app: App, viaMenu = true): Promise<string> {
  bc.guard(app);
  const popup = app.page.context().waitForEvent('page', { timeout: 20000 }).then((p) => p.url()).catch(() => '');
  if (viaMenu) await reportMenu(app, 'Print');
  else await app.click(ICON('Print'), { note: 'Print' });
  await app.sleep(4);
  const url = await popup;
  const win = await ors.modalText(app);
  await app.note(`Print opened: ${url || '(no new tab)'} | window: ${win.slice(0, 200) || '(none)'}`);
  await app.screenshot('print_opened');
  return `${url} ${win}`.trim();
}

/** Close a print preview / window and any extra tab it opened. */
async function closePrint(app: App): Promise<void> {
  for (const p of app.page.context().pages()) if (p !== app.page) await p.close().catch(() => undefined);
  await app.press('Escape', { optional: true, note: 'Close the print window' });
  await app.sleep(1.5);
}

// ------------------------------------------------------------------------------------------------ item master helpers (local)
// QA Billing General item steps as in masters/TC_CPUR_186 and TC_CMAS_060 (Create Item lookups picked from their
// suggestion list as masters/TC_MSTR_005, passed; row + F3 = 'Modify Item'; 'Advance Info' #moreInfo > 'Quantity' with
// the form controls MinimumQuantity / MaximumQuantity / ReorderDays / ReorderQuantity).
const BG = 'QA Billing General';
const SEARCH = 'input[placeholder="Search here.."]';
const itemRow = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]`;

async function pickOption(app: App, box: string, typed: string, option: string): Promise<void> {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()="${option}"]`, { note: `Pick ${option}` });
  await app.sleep(1);
}

async function itemList(app: App, search: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill(SEARCH, search, { note: `Search ${search}` });
  await app.sleep(3);
}

/** A NEW item (Unit PCS, HSN 12345678, GST Sale - 12%, Company `agency`), no opening stock. */
async function createItemBG(app: App, item: string, agency = 'Others'): Promise<void> {
  await itemList(app, item);
  await app.note(`TEST DATA: creating item ${item} (company ${agency})`);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await pickOption(app, '#unit', 'PCS', 'PCS');
  await pickOption(app, '#hsn', '12345678', '12345678');
  await pickOption(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.fill('#txtcompName', agency, { note: `Company ${agency}` });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${agency}"]`, { insideModal: true, note: agency });
  await app.sleep(2);
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Record Saved Successfully');
  await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Do you want to add item Opening', note: 'No opening stock' });
  await app.sleep(2);
  await os.home(app);
}

/** Search the item, select its row, F3 (Edit): 'Modify Item'. */
async function openModify(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${itemRow(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.press('F3', { note: 'Edit (F3)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', name);
}

/** 'Advance Info' ticked and its 'Quantity' section shown. */
async function advanceQuantity(app: App): Promise<void> {
  await app.click('#moreInfo:not(:checked)', { optional: true, note: "Tick 'Advance Info' (when not ticked)" });
  await app.sleep(1.5);
  await app.clickText('Quantity', { optional: true, note: "'Quantity' section" });
  await app.sleep(1);
}

/** Modify Item > Advance Info > Quantity: Min. Quantity = `min`, Update. */
async function setMinQty(app: App, item: string, min: number): Promise<void> {
  await openModify(app, item);
  await advanceQuantity(app);
  const box = '[formcontrolname="MinimumQuantity"] >> visible=true';
  await app.click(box);
  await app.press('Control+a', { target: box });
  await app.fill(box, min, { note: `Min. Quantity ${min}` });
  await app.press('Tab', { target: box });
  await app.sleep(1);
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]', { note: 'Update' });
  await app.sleep(3);
  await app.assertNotVisible('xpath=//*[normalize-space(text())="Modify Item"]', { note: 'the item is updated (form closed)' });
  await os.home(app);
}

/** Clean-up: delete an item this test made (row delete button, Yes). */
async function deleteItem(app: App, item: string): Promise<void> {
  await itemList(app, item);
  await app.click(`xpath=${itemRow(item)}//div[@col-id="Product"]`, { note: `Select ${item}` });
  await app.click(`xpath=${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${item}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await os.home(app);
}

/** One purchase bill (fresh Invoice No.) from `supplier` (created when missing) with the lines [item, qty] at rate 50. */
async function buyItems(app: App, supplier: string, inv: string, lines: [string, number][]): Promise<void> {
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  for (let i = 0; i < lines.length; i++) await pur.itemLine(app, i, lines[i][0], lines[i][1], 0, 50);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  await pur.findBill(app, inv);   // the purchase is really saved: it is in the Purchase Bill list
  await os.home(app);
}

test('Minimum Stock report lists items whose stock is below their minimum',
  { tag: ['@TC_CPUR_197', '@p3', '@reports', '@reorder'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_197', createsData: true });
  const stamp = os.freshName('').replace(/^_/, '');
  const A = `QA_MinA_CPUR197_${stamp}`;
  const B = `QA_MinB_CPUR197_${stamp}`;
  const supplier = `QA_Sup_CPUR197_${stamp}`;
  const inv = `QA197${stamp}`;
  const made: string[] = [];
  let bought = false;

  try {
    await test.step('Precondition: item A Min. Quantity 10, stock 3; item B Min. Quantity 10, stock 30 (made by the script)', async () => {
      await app.useCompany(BG);
      for (const it of [A, B]) {
        await createItemBG(app, it);
        made.push(it);
        await setMinQty(app, it, 10);
      }
      await buyItems(app, supplier, inv, [[A, 3], [B, 30]]);
      bought = true;
    });

    await test.step("1. Open Report > 'Inventory Report' tab > Stock > 'Minimum Stock' (/report/stocksummary/sm-minimum)", async () => {
      await openReport(app, 'Inventory Report', 'Minimum Stock');
    });

    await test.step('2. Select company All and click Ok if asked', async () => {
      await tickAllOk(app, 'Select Agency', true);
      await app.sleep(2);
    });

    let g: ors.Grid = { heads: [], rows: [] };
    await test.step('3. Search item A and item B in the grid', async () => {
      await searchReport(app, A);
      g = await grid(app, 'TC_CPUR_197_A');
      const a = rowsWith(g, A);
      expect(a.length, 'Item A is listed (3 below minimum 10)').toBe(1);
      expect(hasNumber(a[0], 3), 'item A shows its stock 3').toBe(true);
      await searchReport(app, B);
      const gb = await grid(app, 'TC_CPUR_197_B');
      expect(rowsWith(gb, B).length, 'Item B is not listed').toBe(0);
    });

    await test.step('4. Read the column headings', async () => {
      const heads = g.heads.filter((h) => h.trim());
      expect(heads.length, 'the report has column headings').toBeGreaterThan(0);
      const raw = heads.filter((h) => /_/.test(h) || /^[a-z]+([A-Z][a-z0-9]*)+$/.test(h.trim()));
      expect(raw, 'Column headings are proper names (MBC-18845 fix)').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      if (bought) { await pur.deleteBill(app, inv); }
      for (const it of made) await deleteItem(app, it);
      await os.home(app);
    });
  }
});
