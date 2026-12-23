// TC_CPUR_202: Share Current Stock Status by email opens the mail form with the PDF (do not send)   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word, and the expected results). careportal:308791 (Share Icon > Email > Excel/PDF; To auto-populated;
// Subject; Send).
// Company QA Billing General (sheet). No test data is needed: the mail form is only opened and closed.
// NO REAL E-MAIL: 'Send' is never clicked, and for the whole test every request whose address looks like a mail send
// (/send.*mail|mail.*send|sendemail/i) is aborted in the browser (POST only: the app's reads still pass), so nothing can go out even by mistake.
// QUESTION: the Share icon, its Email > PDF entries and the mail form ('To', 'Subject', attachment) have not been
// recorded: they are found by their captions.
// Not destructive.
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

const BG_COMPANY = 'QA Billing General';
const MAIL_SEND = /send.*mail|mail.*send|sendemail/i;
const FIELD = (label: string) => `xpath=(//ngb-modal-window//*[normalize-space(text())="${label}" or normalize-space(text())="${label}:" or normalize-space(text())="${label} :"]/following::*[self::input or self::textarea][1])[1]`;

test('Share Current Stock Status by email opens the mail form with the PDF (do not send)',
  { tag: ['@TC_CPUR_202', '@p3', '@reports', '@share'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_202', createsData: false });
  const blocked: string[] = [];
  await app.page.route(MAIL_SEND, async (r) => {
    if (r.request().method() === 'GET') { await r.continue(); return; }   // reads (settings, status) pass; a send is a POST
    blocked.push(r.request().url());
    await r.abort();
  });
  let since = 0;

  try {
    await test.step("1. Open Report (the 'Combined Report' window opens) > 'Inventory Report' tab > 'Current Stock Status'", async () => {
      await app.useCompany(BG_COMPANY);
      await openReport(app, 'Inventory Report', 'Current Stock Status');
    });

    await test.step("2. In the company list tick 'All' and click 'Ok'", async () => {
      await tickAllOk(app, 'Select Agency');
      await app.sleep(3);
    });

    await test.step('3. Click the Share icon > Email > PDF', async () => {
      await app.click(ICON('Share'), { note: 'Share icon' });
      await app.sleep(1.5);
      await app.clickText('Email', { note: 'Email' });
      await app.sleep(1.5);
      await app.clickText('PDF', { note: 'PDF' });
      await app.sleep(4);
    });

    await test.step("4. Read the 'To' and 'Subject' fields", async () => {
      await app.assertVisible(FIELD('To'), { note: "the mail form shows 'To'" });
      await app.assertVisible(FIELD('Subject'), { note: "and 'Subject'" });
      const to = await app.readValue(FIELD('To'), 'mailTo');
      const subject = await app.readValue(FIELD('Subject'), 'mailSubject');
      await app.note(`Mail form: To '${to}' (pre-filled when the company e-mail is known), Subject '${subject}'`);
      bc.guard(app);
      const form = await ors.modalText(app);
      await app.screenshot('TC_CPUR_202_mail_form');
      expect(form, 'the mail form carries the report as a PDF').toMatch(/\.pdf|pdf/i);
      if (to) expect(to, "'To' holds an e-mail address when pre-filled").toMatch(/@/);
    });

    await test.step("5. Close the mail form (X / Esc) without clicking 'Send'", async () => {
      since = await bc.mark(app);
      await app.click('xpath=((//ngb-modal-window)[last()]//button[contains(@class,"close") or normalize-space()="×" or normalize-space()="Close"])[1]', { optional: true, insideModal: true, note: 'X (close)' });
      await app.press('Escape', { optional: true, ifText: 'Subject', note: 'Esc (when still open)' });
      await app.sleep(3);
      await app.assertNotVisible(FIELD('Subject'), { note: 'the mail form is closed' });
      bc.guard(app);
      const said = await bc.said(app, since);
      expect(said, "After closing nothing is sent and no 'sent' message appears").not.toMatch(/sent|success/i);
      expect(blocked, 'no mail-send request was even tried').toEqual([]);
    });
  } finally {
    await app.page.unroute(MAIL_SEND).catch(() => undefined);
    await app.cleanup(async () => { await os.home(app); });
  }
});
