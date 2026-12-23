// TC_CPUR_206: Party Wise Purchase report for a date range with export and print   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word, and the expected results).
// Test data the script makes itself: two NEW suppliers QA_SupA_CPUR206_<time> / QA_SupB_CPUR206_<time> (they stand for the
// sheet's QA_Supplier_Reg and QA_Supplier) and one purchase bill each today: QA_Item_Exempt 5 x 50 = 250.00 and
// 8 x 50 = 400.00 (0% GST). Each supplier's row must show its own amount (derived from the data made here).
// Data notes: company QA GST Billing General (os.COMPANY; the purchase steps were seen live there).
// QUESTION: the 'Ledger Master-wise Purchase Register' window (tick 'Ledger Name', Enter), the party / month drill-down
// and the three-line menu (Export / Print) have not been recorded.
// Destructive: saves two purchase bills (deleted at the end) and two suppliers.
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

// ------------------------------------------------------------------------------------------------ purchase register helpers (local)
// Purchase - Register(All): opened from the Combined Report (Inventory Report tab) or the side-menu search 'Register'
// (reports/TC_CACC_032). Its twin Sales - Register(All) passed live (TC_CACC_031, TC_DASH_012): title 'Monthly Balance',
// one row per month (col-id Month) with Debit / Credit / Monthly in whole rupees.
// QUESTION: that purchases are in the Debit column of the purchase register is taken from TC_CACC_032 (not run yet).
const REG_ROW = (month: string) => `xpath=//div[@role="row"][.//div[@col-id="Month"][normalize-space()="${month}"]]`;

async function openPurchaseRegister(app: App): Promise<void> {
  await openReport(app, 'Inventory Report', 'Purchase - Register(All)', 'Register');
  await app.waitText('Monthly Balance');
  await app.sleep(2);
}

/** This month's purchases (Debit) in the register, whole rupees. */
async function regMonthValue(app: App): Promise<number> {
  const v = await app.readValue(`${REG_ROW(thisMonth())}//div[@col-id="Debit"]`, 'regDebit', { note: `${thisMonth()} purchases (Debit)` });
  return os.num(v);
}

/** Enter on this month's row: the month's bills are listed. */
async function openRegMonth(app: App): Promise<void> {
  const cell = `${REG_ROW(thisMonth())}//div[@col-id="Month"]`;
  await app.click(cell, { note: `Month ${thisMonth()}` });
  await app.sleep(1);
  await app.press('Enter', { target: cell, note: 'Enter on the month' });
  await app.sleep(4);
}

/** dd-mm-yyyy / dd/mm/yyyy in a text -> Date (local), else null. */
function dateIn(text: string): Date | null {
  const m = /(\d{2})[-/](\d{2})[-/](\d{4})/.exec(text);
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}
function ddmmyyyy(s: string): Date {
  const [d, m, y] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Purchase > Bill list for the period from..to (the list's period button -> #txtfromDate / #txttoDate -> #txtApply, as
 *  app.widenListPeriod does). */
async function purchaseListFor(app: App, from: string, to: string): Promise<void> {
  await pur.purchaseBillList(app);
  await app.click("xpath=(//button[normalize-space()='Today' or normalize-space()='Yesterday' or normalize-space()='This Week' or normalize-space()='Last 7 Days' or normalize-space()='This Month' or normalize-space()='Previous Month' or normalize-space()='Custom'])[1]", { note: 'Date filter of the list' });
  await app.sleep(1);
  await app.fill('#txtfromDate', from, { fixedDate: true, note: `From ${from}` });
  await app.fill('#txttoDate', to, { fixedDate: true, note: `To ${to}` });
  await app.click('#txtApply', { insideModal: true, note: 'Apply' });
  await app.sleep(4);
}

/** Bill rows of the open Purchase Bill list (rows with an Invoice No.) and the amount of each. QUESTION: the list's
 *  amount column is not recorded: a column whose header says Amount / Bill Value / Net is used. */
function listBills(g: ors.Grid): { inv: string; party: string; amount: number }[] {
  return g.rows.filter((r) => (r['col:partyBillNo'] || '').trim())
    .map((r) => ({ inv: r['col:partyBillNo'].trim(), party: (r['col:tmp_LedgerName'] || '').trim(), amount: os.num(cellBy(r, /amount|bill value|net|total/i)) }));
}

test('Party Wise Purchase report for a date range with export and print',
  { tag: ['@TC_CPUR_206', '@p2', '@reports', '@purchase-register'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_206', createsData: true });
  const stamp = os.freshName('').replace(/^_/, '');
  const sups: { name: string; inv: string; amount: number }[] = [
    { name: `QA_SupA_CPUR206_${stamp}`, inv: `QA206A${stamp}`, amount: 250 },
    { name: `QA_SupB_CPUR206_${stamp}`, inv: `QA206B${stamp}`, amount: 400 },
  ];
  const saved: string[] = [];

  try {
    await test.step('Precondition: purchases from two suppliers this month (made by the script)', async () => {
      await app.useCompany(os.COMPANY);
      for (const s of sups) {
        await omore.purchaseBill(app, s.name, s.inv, s.amount);
        saved.push(s.inv);
      }
    });

    await test.step("1. Open Report > 'Inventory Report' tab > 'Purchase - Party Wise'", async () => {
      await openReport(app, 'Inventory Report', 'Purchase - Party Wise', 'Party Wise');
    });

    await test.step("2. In 'Ledger Master-wise Purchase Register' tick the 'Ledger Name' checkbox (all) and press Enter", async () => {
      await app.waitText('Ledger Master-wise Purchase Register');
      await app.click('xpath=(//ngb-modal-window//*[normalize-space(text())="Ledger Name"]/ancestor::*[contains(@class,"ag-header-cell")][1]//*[contains(@class,"ag-checkbox-input") or @type="checkbox"])[1]', { insideModal: true, note: "Tick 'Ledger Name' (all)" });
      await app.sleep(1);
      await app.press('Enter', { note: 'Enter' });
      await app.sleep(4);
    });

    await test.step("3. Click 'Date'; From / To = this month; Ok", async () => {
      await dateFilter(app, monthStart(), day());
      const g = await grid(app, 'TC_CPUR_206_parties');
      for (const s of sups) {
        const r = rowsWith(g, s.name);
        expect(r.length, `${s.name} has its own row (purchases grouped per supplier)`).toBe(1);
        expect(hasNumber(r[0], s.amount), `${s.name}: purchases ${s.amount}`).toBe(true);
      }
    });

    await test.step('4. Press Enter on a month to see its bills', async () => {
      const first = sups[0];
      const cell = `xpath=(//div[@role="row"]//div[@col-id][normalize-space()="${first.name}"])[1]`;
      await app.click(cell, { note: first.name });
      await app.press('Enter', { target: cell, note: `Enter on ${first.name}` });
      await app.sleep(4);
      // QUESTION: the party opens its months first (as the register) or its bills directly: Enter on this month when shown
      const month = `xpath=(//div[@role="row"]//div[@col-id="Month"][normalize-space()="${thisMonth()}"])[1]`;
      if (!app.failed && await app.page.locator(month).isVisible().catch(() => false)) {
        await app.click(month, { note: `Month ${thisMonth()}` });
        await app.press('Enter', { target: month, note: 'Enter on the month' });
        await app.sleep(4);
      }
      const g = await grid(app, 'TC_CPUR_206_bills');
      const bill = g.rows.filter((r) => hasNumber(r, first.amount));
      expect(bill.length, `the month's bills of ${first.name}: the ${first.amount} bill`).toBe(1);
      expect(rowsWith(g, sups[1].name).length, `no bill of ${sups[1].name} under ${first.name}`).toBe(0);
    });

    await test.step('5. Three-line menu > Export', async () => {
      const file = await exportExcel(app);
      expect(file.toLowerCase(), 'Export gives an Excel file').toMatch(/\.xlsx?$/);
      const text = ors.fileText(file);
      await app.note(`Excel: ${text.slice(0, 600)}`);
      expect(text, `the Excel file has the ${sups[0].amount} bill`).toMatch(new RegExp(`${sups[0].amount}(\\.0+)?(\\D|$)`));
    });

    await test.step('6. Three-line menu > Print', async () => {
      const opened = await printOpened(app);
      expect(opened, 'Print shows the party wise register (a print / preview opens)').toMatch(/print|preview|pdf|blob:|purchase|register/i);
      await closePrint(app);
    });
  } finally {
    await app.cleanup(async () => {
      for (const inv of saved) await omore.deletePurchaseBill(app, inv);
      await os.home(app);
    });
  }
});
