// TC_CHEM_094: Sale register summary by M.R. criterion lists sales per MR   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word, and the expected results). onedrive Custome_Sales_Report_v1.0.docx 1.4 (criteria incl. M.R.).
// Company QA Chemist. Settings (Control Room, put back by the fixture): M.R.Master = Yes, M.R Required In Sale? = Yes
// (as sales/TC_CHEM_091).
// Test data the script makes itself: a NEW batch item QA_Itm_CHEM094_<time> (batch QA_B94 bought from QA_Supplier) and
// three cash bills today: two with M.R. QA_MR_A (qty 1 and 2) and one with QA_MR_B (qty 3). The register is read before
// and after the bills: each MR's row must grow by exactly the Invoice Values of that MR's test bills (step 7's "add up
// QA_MR_A's bill totals" uses the values of the bills made here; other bills of the day are in both readings).
// Data note: the M.R. master screen is not recorded: QA_MR_A and QA_MR_B must exist, else the test is BLOCKED.
// QUESTION: the Sale Register screen with Report Type / Criteria / Select All has not been recorded: its boxes are found by
// their labels, the period by the 'Date Filter' window (Alt+D) or the screen's two date boxes. Its total column is the
// one whose heading says Net / Total / Amount / Value.
// Destructive: saves three sale bills and one purchase bill (deleted at the end) and a new item; changes two settings.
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

// ------------------------------------------------------------------------------------------------ chemist data helpers (local)
// Sale bill / item / batch steps of the chemist QA companies, as in sales/TC_CHEM_126 and TC_CHEM_091 (selectors from the
// recorded TC_CHEM_109/112/119/120 and the live-verified lib helpers: outstandingSteps home / pickParty / createParty /
// saveBill / deleteBill; purchaseSteps purchase bill; testData Create Item fields). Agency create: masters/TC_CMAS_090.
const CHEMIST = 'QA Chemist';
const cellX = (row: number, col: string) => `xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`;
let invSeq = 0;
/** A purchase Invoice No. no other run uses (the box keeps 16 characters). */
const freshInv = (tag: string) => `${tag}${os.freshName('').replace(/^_/, '')}${++invSeq}`.slice(0, 16);

/** Sale > Bill > Create (Alt+N). Chemist: the Date box waits for Enter (Cash Account fills in); others open Select Party. */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Bill No.');
  await app.sleep(2);
  if (!(await waitSeen(app, 'Select Party', 3000))) {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill Date (also closes Set Transaction Preferences)' });
    await app.press('Enter', { note: "Bill Date: keep today's date" });
    await app.sleep(3);
  }
}

/** Party of the open bill: Cash Account (already there in a chemist company), or `party` picked / created. */
async function billParty(app: App, party = 'Cash Account', create = false): Promise<void> {
  if (party === 'Cash Account') {
    if (await waitSeen(app, 'Select Party', 1500)) await os.pickParty(app, 'Cash Account');
  } else {
    if (!(await waitSeen(app, 'Select Party', 1500))) {
      await app.click('[formcontrolname="ledgerName"]', { note: 'Party box' });
      await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space opens Select Party' });
      await app.waitText('Select Party');
      await app.sleep(1);
    }
    if (create) await os.createParty(app, party); else await os.pickParty(app, party);
    await pur.closePendingWindow(app);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
}

/** Patient / doctor box of the open bill: Space opens its list; `name` must be in it (else the test is BLOCKED as
 *  missing data: the Patient / Doctor master screens are not recorded). */
async function pickPerson(app: App, box: 'PatientName' | 'DoctorName', name: string): Promise<void> {
  await app.click(`[formcontrolname="${box}"]`, { note: box });
  await app.press('Space', { target: `[formcontrolname="${box}"]`, note: `Space opens the ${box} list` });
  await app.sleep(2);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox" or starts-with(@placeholder,"Search")]', name, { insideModal: true, optional: true, note: `Search ${name}` });
  await app.sleep(2);
  if (!app.failed) bc.needData(await app.page.locator(`xpath=//ngb-modal-window//*[normalize-space(text())="${name}"]`).first().isVisible().catch(() => false), `${box === 'PatientName' ? 'patient' : 'doctor'} ${name}`);
  await app.clickText(name, { insideModal: true, note: name });
  await app.press('Enter', { optional: true, ifText: name });
  await app.sleep(2);
  await app.assertValue(`[formcontrolname="${box}"]`, name, { note: `${box} = ${name}` });
}

/** Line `row`: item from Select Item, batch `batch` from the batch window (first batch when not given), quantity. */
async function addLine(app: App, row: number, item: string, qty: number, batch?: string): Promise<void> {
  if (!(await waitSeen(app, 'Select Item', 1500))) {
    await app.click(cellX(row, 'itemLinkID'), { note: `Product cell of line ${row + 1}` });
    await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
    if (!(await waitSeen(app, 'Select Item', 3000))) await app.press('Enter', { note: 'Enter on the Product cell opens Select Item' });
    await app.waitText('Select Item');
  }
  await app.sleep(1);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  if (await waitSeen(app, 'Closing Qty.', 6000)) {
    if (batch) {
      await app.click(`xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="${batch}"]`, { insideModal: true, note: `Batch ${batch}` });
      await app.sleep(1);
    }
    await app.press('Enter', { note: batch ? `Take batch ${batch}` : 'Take the first batch' });
    await app.sleep(2);
  }
  if (batch) await app.assertVisible(`xpath=(//div[@row-index="${row}"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Line ${row + 1}: batch ${batch}` });
  await pur.cellAt(app, row, 'quantity', qty);
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert (below cost): Yes' });
}

/** Line `row` with a narcotic / Schedule item that must already be in the company (else BLOCKED as missing data). */
async function addNamedLine(app: App, row: number, item: string, qty: number, what: string): Promise<void> {
  if (!(await waitSeen(app, 'Select Item', 1500))) {
    await app.click(cellX(row, 'itemLinkID'), { note: `Product cell of line ${row + 1}` });
    await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item' });
  }
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2.5);
  if (!app.failed) bc.needData((await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`).count()) > 0, `${what} ${item} with stock`);
  await addLine(app, row, item, qty);
}

/** Invoice Value of the open bill (footer). */
async function billValue(app: App): Promise<number> {
  bc.guard(app);
  const v = os.num(await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[last()]').innerText().catch(() => ''));
  await app.note(`Invoice Value ${v}`);
  return v;
}

/** Save the open bill (F10, Mode Of Payment SAVE); returns its Bill No. and Invoice Value. Ends on the dashboard. */
async function saveBill(app: App): Promise<{ no: string; value: number }> {
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const value = app.failed ? 0 : await billValue(app);
  await os.saveBill(app);
  return { no, value };
}

/** Clean-up: delete a sale bill this test saved (Sale > Bill list, row menu, Delete, Yes). */
async function dropBill(app: App, no: string): Promise<void> {
  if (!no) return;
  await app.cleanup(async () => {
    await os.deleteBill(app, no);
    await os.home(app);
  });
}

/** Master > Inventory Master > Agency > Create: a new agency (item company) `name` (masters/TC_CMAS_090). */
async function createAgency(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Agency', { insideModal: true, note: 'Menu search: Agency' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Agency"]', { insideModal: true, note: 'Master / Inventory Master / Agency' });
  await app.waitText('List');
  await app.sleep(2);
  await app.note(`TEST DATA: creating agency ${name}`);
  await app.press('F2', { note: 'Create' });
  await app.sleep(2);
  await app.fill('#txtCName', name, { note: `Agency ${name}` });
  await app.press('F10', { note: 'Save' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Item List > Create Item: Unit PCS, first HSN, a tax category, Company `agency` (Others by default); no opening stock. */
async function createItem(app: App, item: string, agency = 'Others'): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.note(`TEST DATA: creating item ${item} (company ${agency})`);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', agency, { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${agency}"]`, { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', agency);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Purchase > Bill: `qty` of `item` batch `batch` (expiry MMYY) at rate 50 from `supplier` (created when missing),
 *  with a fresh Invoice No.; returns the Invoice No. (testData.buyBatch steps, own invoice number). */
async function buyBatch(app: App, o: { item: string; batch: string; mmyy: string; qty: number; supplier: string; inv?: string }): Promise<string> {
  const inv = o.inv ?? freshInv('QB');
  if (app.failed) return inv;
  await app.note(`TEST DATA: buying ${o.qty} of ${o.item} batch ${o.batch} (exp ${o.mmyy}) from ${o.supplier}, Invoice No. ${inv}`);
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, o.supplier);
  await pur.billHeader(app, inv);
  const ready = async () => await app.page.locator('#txt-itemLinkID-0').first().isVisible().catch(() => false)
    || await app.page.getByText('Select Item').first().isVisible().catch(() => false);
  if (!(await ready()) && !app.failed) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
    await app.sleep(1.5);
    if (!(await ready())) { await app.press('Enter', { note: 'Enter on the Product cell' }); await app.sleep(1.5); }
  }
  await pur.pickItem(app, o.item);
  await pur.newBatch(app, o.batch);
  await pur.expiry(app, o.mmyy, 'Enter');
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Expired / near-expiry batch: Yes (when asked)' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
  await pur.cell(app, 'quantity', o.qty);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  if (await app.page.getByText('Batch Details').first().isVisible().catch(() => false)) {
    await app.fill('#txtmrp', '80', { insideModal: true, optional: true, note: 'Batch M.R.P. 80' });
    await app.fill('#txtratea', '70', { insideModal: true, optional: true, note: 'Batch Rate A 70' });
    for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Close the batch window' });
  }
  await app.sleep(1.5);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  await pur.findBill(app, inv);   // the purchase is really saved: it is in the Purchase Bill list
  await os.home(app);
  return inv;
}

/** MMYY of the month `days` from today (the purchase Expiry cell takes month and year). */
function mmyyIn(days: number): string {
  const d = today(days);
  return `${pad2(d.getMonth() + 1)}${String(d.getFullYear()).slice(2)}`;
}

/** Sale bill of Cash Account (or `party`), lines [item, qty, batch?]; optional patient / doctor. Returns no + value. */
async function cashBill(app: App, lines: [string, number, string?][], o: { party?: string; create?: boolean; patient?: string; doctor?: string; named?: string; mr?: string } = {}): Promise<{ no: string; value: number; batches: string[] }> {
  await newBill(app);
  await billParty(app, o.party ?? 'Cash Account', o.create);
  await app.press('Escape', { optional: true, ifText: 'PATIENT LIST', note: 'Close the patient list (picked below when needed)' });
  if (o.patient) await pickPerson(app, 'PatientName', o.patient);
  if (o.doctor) await pickPerson(app, 'DoctorName', o.doctor);
  for (let i = 0; i < lines.length; i++) {
    const [item, qty, batch] = lines[i];
    if (o.named && item === o.named) await addNamedLine(app, i, item, qty, 'item');
    else await addLine(app, i, item, qty, batch);
  }
  if (o.mr) await pickMr(app, o.mr);
  const batches: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    batches.push(app.failed ? '' : (await app.page.locator(cellX(i, 'batchLinkID')).innerText().catch(() => '')).trim());
  }
  await app.note(`Bill lines: ${JSON.stringify(lines.map((l, i) => [l[0], l[1], batches[i]]))}`);
  return { ...(await saveBill(app)), batches };
}

/** M.R. of the open bill from 'Select MR' (Space on the M.R. field; sales/TC_CHEM_091). The M.R. master screen is not
 *  known, so a missing MR blocks the test as missing data. */
async function pickMr(app: App, mr: string): Promise<void> {
  await app.click('[formcontrolname="mrName"]', { note: 'M.R. field' });
  await app.press('Space', { target: '[formcontrolname="mrName"]', note: 'Space opens Select MR' });
  await app.waitText('Select MR');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox" or starts-with(@placeholder,"Search")]', mr, { insideModal: true, optional: true, note: `Search ${mr}` });
  await app.sleep(2);
  const row = `xpath=//ngb-modal-window//div[@col-id][normalize-space()="${mr}"]`;
  if (!app.failed) bc.needData((await app.page.locator(row).count()) > 0, `M.R. ${mr} (Select MR list)`);
  await app.click(row, { insideModal: true, note: `M.R. ${mr}` });
  await app.press('Enter', { optional: true, ifText: 'Select MR' });
  await app.sleep(2);
}

/** The item must already be in the company (Item List search); else the test is BLOCKED as missing data. */
async function needItem(app: App, item: string, what: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  if (!app.failed) bc.needData((await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`).count()) > 0, `${what} ${item}`);
  await os.home(app);
}

// Expiry setting (CR 116): Sale bill gear > Advance Setting > 'Expiry & MFG4' > Configure > 'Expiry Date Required?'
// (#isExpiaryDate) > Save (sales/TC_CHEM_017, passed 20-Nov-2026; masters/TC_CMAS_094). Not a Control Room row the
// fixture puts back: the spec reads it first and puts it back in a finally block.
const EXP_SELECT = '#isExpiaryDate >> visible=true';
async function openExpirySetting(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+N', { note: 'New Sale Bill (its gear holds the expiry setting)' });
  await app.waitText('Bill No.');
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list' });
  await app.sleep(1.5);
  await app.click('#aControlRoomSetting', { note: 'Bill Settings (gear)' });
  await app.sleep(2.5);
  await app.click('xpath=(//tabs//ul/li)[last()]', { note: 'Advance Setting tab' });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()=\'Expiry & MFG4\']/ancestor::*[.//button[normalize-space()=\'Configure\']][1]//button[normalize-space()=\'Configure\']', { note: "Configure on 'Expiry & MFG4'" });
  await app.waitText('Expiry Date Required?');
  await app.sleep(1.5);
}
/** Set 'Expiry Date Required?' to `want` (when given) and save; returns the value shown before. */
async function expirySetting(app: App, want?: string): Promise<string> {
  await openExpirySetting(app);
  const was = app.failed ? '' : await app.page.locator(EXP_SELECT).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  }).catch(() => '');
  await app.note(`Expiry Date Required? is '${was}'`);
  if (want && want !== was) {
    await app.select('#isExpiaryDate', want, { note: `Expiry Date Required? = ${want}` });
    await app.sleep(2);
    await app.assertValue(EXP_SELECT, want);
    await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true, note: 'Save the Expiry & MFG settings' });
    await app.sleep(3);
  }
  await app.press('Escape', { optional: true, note: 'Close the settings panel' });
  await app.sleep(2);
  await os.home(app);
  return was;
}

/** A NEW batch item of `agency` with its batches [name, expiry MMYY] bought (`qty` each, one purchase bill per batch from
 *  `supplier`). Returns the purchase Invoice Nos. (`invs` collects them too, for the clean-up). */
async function freshBatchItem(app: App, item: string, batches: [string, string][], invs: string[], o: { supplier?: string; agency?: string; qty?: number } = {}): Promise<string[]> {
  await createItem(app, item, o.agency ?? 'Others');
  const mine: string[] = [];
  for (const [batch, mmyy] of batches) {
    const inv = await buyBatch(app, { item, batch, mmyy, qty: o.qty ?? 20, supplier: o.supplier ?? 'QA_Supplier' });
    mine.push(inv);
    invs.push(inv);
  }
  return mine;
}

/** Clean-up: delete the purchase bills this test saved (every step optional: pur.deleteBill). */
async function dropPurchases(app: App, invs: string[]): Promise<void> {
  if (!invs.length) return;
  await app.cleanup(async () => {
    for (const inv of invs) await pur.deleteBill(app, inv);
    await os.home(app);
  });
}

/** Today in the report's two usual forms (dd-mm-yyyy, dd/mm/yyyy). */
const todayRe = () => new RegExp(day().replace(/-/g, '[-/]'));

const MRS = ['QA_MR_A', 'QA_MR_B'];

/** The box after the label `label`: a select gets the option `value`, an input is typed and the option picked. */
async function setField(app: App, label: string, value: string): Promise<void> {
  const box = `xpath=(//*[normalize-space(text())="${label}" or normalize-space(text())="${label} :" or normalize-space(text())="${label}:"]/following::*[self::select or self::input][1])[1]`;
  bc.guard(app);
  const tag = await app.page.locator(box).evaluate((e) => e.tagName).catch(() => '');
  if (tag === 'SELECT') {
    await app.select(box, value, { note: `${label} = ${value}` });
  } else {
    await app.fill(box, value, { note: `${label} = ${value}` });
    await app.sleep(2);
    await app.click(`xpath=(//*[@role="option" or self::li][normalize-space()="${value}"])[1]`, { optional: true, note: `Pick ${value}` });
  }
  await app.sleep(1);
}

/** Steps 1-6 of the sheet: the Sale Register, today, Summary by M.R., Select All, OK; each MR's rows and total. */
async function mrSummary(app: App, shot: string, step?: (n: string, f: () => Promise<void>) => Promise<void>): Promise<Record<string, { rows: number; total: number }>> {
  const run = step ?? (async (_n: string, f: () => Promise<void>) => f());
  await run('1. Open Report > Sale Register', async () => {
    await openReport(app, 'Inventory Report', ['Sale Register', 'Sales Register'], 'Sale Register');
  });
  await run('2. Set the period to today', async () => {
    if (await waitSeen(app, 'Report Type', 3000)) {
      // the register's own filter screen: its From / To date boxes
      const date = (n: number) => `xpath=(//input[contains(@class,"mydate") or contains(@id,"romDate") or contains(@id,"oDate")])[${n}]`;
      await app.fill(date(1), day(), { fixedDate: true, note: `From ${day()}` });
      await app.fill(date(2), day(), { fixedDate: true, note: `To ${day()}` });
    } else {
      await dateFilter(app, day(), day());
    }
  });
  await run('3. Report Type = Summary', async () => { await setField(app, 'Report Type', 'Summary'); });
  await run('4. Criteria = M.R.', async () => { await setField(app, 'Criteria', 'M.R.'); });
  await run('5. Click Select All and OK', async () => {
    await app.click('xpath=(//button[normalize-space()="Select All"] | //*[normalize-space(text())="Select All"])[1]', { note: 'Select All' });
    await app.sleep(1);
    await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="F10 Ok"])[last()]', { note: 'OK' });
    await app.sleep(5);
  });
  const out: Record<string, { rows: number; total: number }> = {};
  await run('6. Read the rows', async () => {
    const g = await grid(app, shot);
    for (const m of MRS) {
      const r = rowsWith(g, m);
      out[m] = { rows: r.length, total: r.reduce((s, x) => s + os.num(cellBy(x, /net|total|amount|value/i)), 0) };
    }
    await app.note(`MR totals: ${JSON.stringify(out)}`);
  });
  return out;
}

test('Sale register summary by M.R. criterion lists sales per MR',
  { tag: ['@TC_CHEM_094', '@p2', '@reports', '@mr'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_094', createsData: true });
  const item = os.freshName('QA_Itm_CHEM094');
  const invs: string[] = [];
  const bills: { no: string; value: number; mr: string }[] = [];
  let before: Record<string, { rows: number; total: number }> = {};
  let after: Record<string, { rows: number; total: number }> = {};

  try {
    await test.step('Precondition: saved bills today: at least two with M.R. QA_MR_A and one with QA_MR_B (made by the script)', async () => {
      await app.useCompany(CHEMIST);
      await app.setSetting('M.R.Master = Yes');
      await app.setSetting('M.R Required In Sale? = Yes');
      await freshBatchItem(app, item, [['QA_B94', '1228']], invs);
      before = await mrSummary(app, 'TC_CHEM_094_before');
      for (const [mr, qty] of [['QA_MR_A', 1], ['QA_MR_A', 2], ['QA_MR_B', 3]] as [string, number][]) {
        const b = await cashBill(app, [[item, qty, 'QA_B94']], { mr });
        bills.push({ no: b.no, value: b.value, mr });
      }
      await app.note(`test bills: ${JSON.stringify(bills)}`);
    });

    after = await mrSummary(app, 'TC_CHEM_094_after', async (n, f) => { await test.step(n, f); });

    await test.step("7. Add up QA_MR_A's bill totals from the Sale > Bill list and compare", async () => {
      for (const m of MRS) {
        expect(after[m]?.rows, `One row for ${m}`).toBe(1);
        const mine = bills.filter((b) => b.mr === m).reduce((s, b) => s + b.value, 0);
        expect(mine, `the test bills of ${m} have a value`).toBeGreaterThan(0);
        expect(Math.round((after[m].total - (before[m]?.total ?? 0)) * 100) / 100, `${m}: the row's total equals the sum of that MR's bills (${mine} added)`).toBe(Math.round(mine * 100) / 100);
      }
    });
  } finally {
    for (const b of bills) await dropBill(app, b.no);
    await dropPurchases(app, invs);
    await app.cleanup(async () => { await os.home(app); });
  }
});
