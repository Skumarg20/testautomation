// TC_CPUR_205: Purchase register total for a month equals the Purchase Bill list total for the same month   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word, and the expected results).
// Test data the script makes itself: a NEW supplier QA_Sup_CPUR205_<time> and two purchase bills of it today (this month):
// QA_Item_Exempt 4 x 50 = 200.00 and 7 x 50 = 350.00 (0% GST: taxable = invoice value). Both screens are read before and
// after the two bills, so each must grow by exactly 550.00 and 2 bills (derived from the data made here), and then the
// sheet's check (register total = list total, same count) is made on the whole month.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General has no live-verified purchase
// steps). QUESTION: the sheet wants bills with bill discount, freight and round off; the bill-discount / freight lines of
// the purchase form are not recorded, so the two bills are plain. QUESTION: the register shows the taxable value in whole
// rupees and the list shows the invoice value: in a month with GST bills the two differ; the sheet's equality is asserted.
// QUESTION: the bill count of the register is the number of bill rows after Enter on the month (not recorded).
// Destructive: saves two purchase bills (deleted at the end) and a supplier.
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

/** Register: this month's total and its bill rows (Enter on the month). */
async function registerMonth(app: App): Promise<{ total: number; bills: number; mine: number }> {
  await openPurchaseRegister(app);
  await dateFilter(app, monthStart(), day());
  const total = await regMonthValue(app);
  await openRegMonth(app);
  const g = await grid(app);
  const bills = g.rows.filter((r) => !/total/i.test(Object.values(r).join(' ').slice(0, 80)) && dateIn(Object.values(r).join(' '))).length;
  await app.note(`Register ${thisMonth()}: total ${total}, ${bills} bills`);
  return { total, bills, mine: 0 };
}

/** Purchase Bill list filtered to this month: total and count. */
async function listMonth(app: App, supplier: string): Promise<{ total: number; bills: number; mine: number }> {
  await purchaseListFor(app, monthStart(), day());
  const g = await grid(app);
  const rows = listBills(g);
  const total = Math.round(rows.reduce((s, r) => s + r.amount, 0) * 100) / 100;
  const mine = rows.filter((r) => r.party === supplier).reduce((s, r) => s + r.amount, 0);
  await app.note(`Purchase Bill list ${thisMonth()}: total ${total}, ${rows.length} bills, of ${supplier}: ${mine}`);
  return { total, bills: rows.length, mine };
}

test('Purchase register total for a month equals the Purchase Bill list total for the same month',
  { tag: ['@TC_CPUR_205', '@p1', '@reports', '@purchase-register'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_205', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR205');
  const stamp = os.freshName('').replace(/^_/, '');
  const bills: [string, number][] = [[`QA205A${stamp}`, 200], [`QA205B${stamp}`, 350]];
  const OURS = 550;
  const saved: string[] = [];
  let regBefore = { total: 0, bills: 0, mine: 0 };
  let listBefore = { total: 0, bills: 0, mine: 0 };
  let reg = { total: 0, bills: 0, mine: 0 };

  try {
    await test.step('Before the test bills: register and Purchase Bill list of this month (for the derived check)', async () => {
      await app.useCompany(os.COMPANY);
      regBefore = await registerMonth(app);
      listBefore = await listMonth(app, supplier);
    });

    await test.step('Precondition: several purchase bills in one month (two made by the script, 200.00 and 350.00)', async () => {
      for (const [inv, amount] of bills) {
        await omore.purchaseBill(app, supplier, inv, amount);
        saved.push(inv);
      }
    });

    await test.step("1. Open Report > 'Inventory Report' tab > 'Purchase - Register(All)'; Date = that month; Ok", async () => {
      await openPurchaseRegister(app);
      await dateFilter(app, monthStart(), day());
    });

    await test.step('2. Note the total and bill count', async () => {
      reg = { ...reg, total: await regMonthValue(app) };
      await openRegMonth(app);
      const g = await grid(app, 'TC_CPUR_205_register');
      reg.bills = g.rows.filter((r) => !/total/i.test(Object.values(r).join(' ').slice(0, 80)) && dateIn(Object.values(r).join(' '))).length;
      reg.mine = rowsWith(g, supplier).length;
      await app.note(`Register: total ${reg.total}, ${reg.bills} bills (${reg.mine} of the test supplier)`);
      expect(reg.mine, 'the register lists both test bills').toBe(2);
      expect(reg.total - regBefore.total, 'the register total grew by the two test bills (550)').toBe(OURS);
      expect(reg.bills - regBefore.bills, 'the register count grew by 2').toBe(2);
    });

    let list = { total: 0, bills: 0, mine: 0 };
    await test.step('3. Open Purchase > Bill list; set the date filter to the same month', async () => {
      list = await listMonth(app, supplier);
      await app.screenshot('TC_CPUR_205_list');
    });

    await test.step('4. Note the list total and bill count', async () => {
      expect(list.mine, 'the list has both test bills (550.00)').toBe(OURS);
      expect(Math.round((list.total - listBefore.total) * 100) / 100, 'the list total grew by 550.00').toBe(OURS);
      expect(list.bills - listBefore.bills, 'the list count grew by 2').toBe(2);
    });

    await test.step('5. If they differ, compare bill by bill', async () => {
      await app.note(`Register ${reg.total} / ${reg.bills} bills; list ${list.total} / ${list.bills} bills`);
      // the register shows whole rupees (TC_CACC_031): the list total is compared without its paise
      expect(reg.total, 'Register total equals the Purchase Bill list total').toBe(Math.trunc(list.total));
      expect(reg.bills, 'Bill count is the same').toBe(list.bills);
    });
  } finally {
    await app.cleanup(async () => {
      for (const inv of saved) await omore.deletePurchaseBill(app, inv);
      await os.home(app);
    });
  }
});
