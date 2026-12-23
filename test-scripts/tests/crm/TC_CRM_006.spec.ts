// TC_CRM_006: Assign To with no bill ticked is refused   (P2)
// Source: test-cases/library/crm.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Settings: Control Room 4131 'Home Delivery' = Yes (precondition; the fixture puts it back). Company QA Chemist.
// QUESTION: the exact warning text and whether the window opens with no row ticked were not found in the code KB; the sheet
// allows "does not open (or opens with nothing to assign)". The spec asserts a warning asking to select a bill (words
// "select" + bill/row/record) and that nothing is saved.
// Destructive: no (nothing may be saved; if the window opens it is closed with Esc, never OK).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Request, Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import { settings } from '../../lib/config';
// ---------------------------------------------------------------- local helpers (CRM screens)
// Sidebar selectors from ai-projects e2e/pages/accounting/accounting_menu.py + pages/crm/crm_menu.py (seen live 09/10-Oct-2026):
// the sidebar is div.lft-cmp (toggle span.lft-toggle-bar), each group is an li.grandParent whose link is named
// "<icon alt> <label>" (e.g. "CRM CRM"), its entries are the links of the group's inner list.
const CRM_LINK = /^(CRM )?CRM$/;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pad2 = (n: number) => String(n).padStart(2, '0');
/** A made-up test mobile number (9000000xxx): never a real customer's. */
const fakeMobile = () => `9000000${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;

/** Open an app path by URL. Not app.goto: its not-authorized check SKIPS the test, and here that page must FAIL it. */
async function openPath(app: App, p: string): Promise<void> {
  await app.note(`Open ${p} by URL`);
  await app.page.goto(`${settings.BASE_URL}${p}`, { waitUntil: 'domcontentloaded' });
  await app.page.waitForLoadState('load').catch(() => undefined);
  await app.sleep(3);
}

/** Is the app's not-authorized / access-denied page shown? */
async function notAuthorizedShown(app: App): Promise<boolean> {
  if (await app.page.locator('error-page >> visible=true').count().catch(() => 0)) return true;
  const body = (await app.page.innerText('body').catch(() => '')).toLowerCase();
  return /not authori[sz]ed|access denied|don't have (the )?permission/.test(body);
}

/** The h1 heading of the open screen. */
const heading = (app: App, name: string | RegExp) => app.page.getByRole('heading', { name, level: 1 });

function crmSection(app: App) {
  return app.page.locator('li.grandParent').filter({ has: app.page.getByRole('link', { name: CRM_LINK }) }).first();
}

/** Open the left sidebar (menu icon) if it is collapsed. */
async function openSidebar(app: App): Promise<void> {
  const side = app.page.locator('div.lft-cmp').first();
  if (!(await side.isVisible().catch(() => false))) {
    await app.click('span.lft-toggle-bar', { note: 'Open the left sidebar (menu icon)' });
    await app.sleep(1.5);
  }
  await expect(side, 'the left sidebar is open').toBeVisible({ timeout: 15000 });
}

/** Click the "CRM" group until its entries show (the first click can be eaten by the menu animation). */
async function expandCrm(app: App): Promise<void> {
  const group = app.page.getByRole('link', { name: CRM_LINK }).first();
  await expect(group, 'a "CRM" group is present in the sidebar').toBeVisible({ timeout: 30000 });
  const entries = crmSection(app).getByRole('list').getByRole('link');
  for (let i = 0; i < 3 && !(await entries.first().isVisible().catch(() => false)); i++) {
    await group.click();
    await app.sleep(1.5);
  }
  await expect(entries.first(), 'the CRM group is expanded and shows its entries').toBeVisible({ timeout: 10000 });
}

/** The entries listed under CRM, top to bottom. */
async function crmEntries(app: App): Promise<string[]> {
  await openSidebar(app);
  await expandCrm(app);
  const links = crmSection(app).getByRole('list').getByRole('link');
  return (await links.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** Sidebar: CRM > `entry` (fails when the entry is not listed). */
async function openCrmEntry(app: App, entry: string): Promise<void> {
  await openSidebar(app);
  await expandCrm(app);
  const link = crmSection(app).getByRole('link', { name: new RegExp(`^(${esc(entry)} )?${esc(entry)}$`) }).first();
  await expect(link, `CRM > ${entry} is in the sidebar`).toBeVisible({ timeout: 15000 });
  await link.click();
  await app.sleep(3);
}

/** Is `entry` listed under CRM right now? */
async function crmHas(app: App, entry: string): Promise<boolean> {
  return (await crmEntries(app)).some((e) => e.toLowerCase() === entry.toLowerCase());
}

/** Wait (at most `ms`) until the toasts seen so far match `re`; returns all toasts seen. */
async function toastMatching(app: App, read: () => Promise<string>, re: RegExp, ms = 20000): Promise<string> {
  let t = '';
  for (let w = 0; w <= ms; w += 500) {
    t = await read();
    if (re.test(t)) break;
    await app.page.waitForTimeout(500);
  }
  return t;
}
// ---------------------------------------------------------------- local helpers (Home Delivery)
// Screen: /homedelivery (HomeDeliveryComponent, Modules/dashboard.module.ts:41). Layout seen live 10-Oct-2026
// (ai-projects e2e/specs/crm-module.md 'Home Delivery', pages/crm/home_delivery.py): h1 "Home Delivery", radios
// Pending / Delivered / Counter Delivery / All, button "Assign To/Alt+Y", "Total Pending Orders : N", ag-grid columns.
// The Assign Salesperson / Update Status window is SalesPerson (salesperson.component.ts; form fields selMR, selStatus,
// fromTime; heading "Assign Salesperson" or "Update Status"). Its controls were never seen live.
const HD_PATH = '/homedelivery';
const statusRadio = (app: App, name: string) => app.page.getByRole('radio', { name, exact: true });

/** CRM > Home Delivery when the entry is listed, else the URL /homedelivery (the sheet's own alternative). */
async function openHomeDelivery(app: App): Promise<void> {
  if (await crmHas(app, 'Home Delivery')) await openCrmEntry(app, 'Home Delivery');
  else {
    await app.note('Home Delivery is not listed under CRM: opened by its URL, as the sheet allows');
    await openPath(app, HD_PATH);
  }
  await expect(heading(app, 'Home Delivery'), 'Home Delivery opens with heading "Home Delivery"').toBeVisible({ timeout: 60000 });
  expect(await notAuthorizedShown(app), 'Home Delivery does not show the not-authorized page').toBe(false);
  await app.sleep(2);
}

/** N of "Total Pending Orders : N". */
async function pendingOrders(app: App): Promise<number> {
  const t = app.page.getByText(/Total Pending Orders\s*:\s*\d+/).first();
  await expect(t, '"Total Pending Orders : N" is shown').toBeVisible({ timeout: 30000 });
  return parseInt(/(\d+)\s*$/.exec((await t.innerText()).trim())?.[1] ?? 'NaN', 10);
}

/** Header text -> cell text of the Home Delivery grid row whose a cell reads `invoice` (null when no such row). */
async function hdRow(app: App, invoice: string): Promise<Record<string, string> | null> {
  return app.page.evaluate((inv) => {
    const cell = [...document.querySelectorAll('[role=row][row-index] [col-id]')]
      .find((c) => !c.closest('ngb-modal-window') && ((c as HTMLElement).innerText || '').trim() === inv);
    if (!cell) return null;
    const root = cell.closest('.ag-root') || document;
    const idx = cell.closest('[row-index]')!.getAttribute('row-index');
    const head: Record<string, string> = {};
    root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) head[h.getAttribute('col-id')!] = t;
    });
    const out: Record<string, string> = {};
    root.querySelectorAll(`[role=row][row-index="${idx}"] [col-id]`).forEach((c) => {
      const id = c.getAttribute('col-id')!;
      const v = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      out['#' + id] = v;
      if (head[id]) out[head[id]] = v;
    });
    return out;
  }, invoice);
}

/** XPath of the grid row(s) of `invoice` (all row containers with the same row-index, pinned columns too). */
const rowOf = (invoice: string) =>
  `//div[@role="row"][@row-index=(//div[@role="row"][.//div[@col-id][normalize-space()="${invoice}"]])[1]/@row-index]`;

/** Tick the check box of the row of `invoice`. */
async function tickBill(app: App, invoice: string): Promise<void> {
  await app.click(`xpath=(${rowOf(invoice)}//*[contains(@class,"ag-selection-checkbox") or self::input[@type="checkbox"]])[1]`,
    { note: `Tick the row of Invoice No. ${invoice}` });
  await app.sleep(1);
}

/** Is any row check box ticked? */
async function anyRowTicked(app: App): Promise<boolean> {
  return app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index]')].some((r) =>
    !r.closest('ngb-modal-window') && (r.classList.contains('ag-row-selected')
      || [...r.querySelectorAll('input[type=checkbox]')].some((i) => (i as HTMLInputElement).checked))));
}

/** Choose `value` (by its visible text) in a box of the open window: a <select>, else a typeahead / ng-select.
 *  QUESTION: the selMR / selStatus controls of the SalesPerson window were never seen live. */
async function chooseInWindow(app: App, formControl: string, value: string): Promise<void> {
  const sel = `ngb-modal-window [formcontrolname="${formControl}"]`;
  const tag = await app.page.locator(sel).first().evaluate((e) => e.tagName.toLowerCase()).catch(() => '');
  if (tag === 'select') {
    await app.select(sel, value, { insideModal: true, note: `${formControl} = ${value}` });
  } else {
    await app.click(sel, { insideModal: true, note: `Open ${formControl}` });
    await app.sleep(1);
    await app.click(`xpath=//*[self::li or self::div or self::span or self::button or self::option][normalize-space()="${value}"][not(ancestor::*[@role="row"])]`,
      { insideModal: true, note: `${formControl} = ${value}` });
  }
  await app.sleep(1);
}

/** OK of the open Assign Salesperson / Update Status window. */
async function okWindow(app: App): Promise<void> {
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="ok" or starts-with(normalize-space(),"OK")]',
    { insideModal: true, note: 'OK' });
  await app.sleep(2);
}

/** Master > Ledger (Alt+L) > Create/F2: a NEW salesperson (M.R.) ledger, group Creditors(Field Staff) (the group of the
 *  verified M.R. ledger QA_MR_1, artifacts/verify/cases/TC_SALE_212.yaml). Steps of tests/accounting/DATA_ACC_contra_ledgers.
 *  QUESTION: that the Assign Salesperson list (Ledger.GetMRList) lists this group was not seen live. */
async function createSalesman(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Salesperson ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', 'Field');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Creditors(Field Staff)"]', { note: 'Group Creditors(Field Staff)' });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Creditors(Field Staff)');
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', fakeMobile(), { note: 'Test mobile 9000000xxx' });
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** In the open 'Select Party' window: Create/F2 a NEW debtor `party` with a test mobile (9000000xxx) and pick it
 *  (lib/outstandingSteps.createParty, live-verified, with a made-up mobile number instead of a random one). */
async function createCustomer(app: App, party: string): Promise<void> {
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', fakeMobile(), { insideModal: true, note: 'Mobile No. (test number 9000000xxx)' });
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.pickParty(app, party);
}

// Sale bill controls from the locator crawl (backend/locators/locators_registry.json, screen sale_bill, as used by
// sales/TC_GRBI_235): Home Delivery tick input[formcontrolname="isHomeDelivery"], delivery date input[id^="txtDeliveryDate"].
const HD_TICK = 'input[formcontrolname="isHomeDelivery"]';
const DDATE = 'input[id^="txtDeliveryDate"]';

/** A credit sale bill of `amount` (QA_Item_Exempt x amount/50, 0% GST) for a NEW customer, with Home Delivery ticked
 *  and the Delivery Date left as offered (= bill date). Returns { bill no., delivery date shown }. */
async function homeDeliveryBill(app: App, party: string, amount: number): Promise<{ no: string; ddate: string }> {
  await os.newSaleBill(app);
  await createCustomer(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await os.itemLine(app, amount);
  await app.click(`${HD_TICK} >> visible=true`, { note: "Tick 'Home Delivery'" });
  await app.sleep(1.5);
  expect(await app.page.locator(`${HD_TICK} >> visible=true`).first().isChecked(), "'Home Delivery' is ticked on the bill").toBe(true);
  const ddate = (await app.page.locator(`${DDATE} >> visible=true`).first().inputValue().catch(() => '')).trim();
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);
  return { no, ddate };
}

/** dd-mm-yyyy of today. */
function todayDmy(): string {
  const d = new Date();
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
}
/** '16-12-2026' / '16/12/2026' / '16 Dec 2026' -> '16-12-2026' ('' when no date). */
function dmyOf(t: string): string {
  const m = /(\d{1,2})[-/ ](\d{1,2}|[A-Za-z]{3})[-/ ](\d{4})/.exec(String(t ?? ''));
  if (!m) return '';
  const mon = /\d/.test(m[2]) ? parseInt(m[2], 10)
    : ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[2].toLowerCase()) + 1;
  return `${pad2(parseInt(m[1], 10))}-${pad2(mon)}-${m[3]}`;
}

/** Sale Person of every row of the grid. */
async function salePersons(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const root = document.querySelector('.ag-root');
    if (!root) return [];
    const head = [...root.querySelectorAll('.ag-header-cell[col-id]')].find((h) => ((h as HTMLElement).innerText || '').trim() === 'Sale Person');
    if (!head) return [];
    return [...root.querySelectorAll(`[role=row][row-index] [col-id="${head.getAttribute('col-id')}"]`)].map((c) => ((c as HTMLElement).innerText || '').trim());
  });
}

test('Assign To with no bill ticked is refused',
  { tag: ['@TC_CRM_006', '@p2', '@crm', '@home-delivery', '@negative'] }, async ({ app }) => {
  app.meta({ id: 'TC_CRM_006', createsData: false });
  await app.useCompany('QA Chemist');
  await app.ensureSetting('Home Delivery = Yes');
  await os.home(app);
  let before: string[] = [];
  let toasts: () => Promise<string> = async () => '';

  await test.step('1. Open CRM > Home Delivery', async () => {
    await openHomeDelivery(app);
    before = await salePersons(app);
  });

  await test.step('2. Make sure no row check box is ticked', async () => {
    expect(await anyRowTicked(app), 'no row check box is ticked').toBe(false);
  });

  await test.step('3. Click "Assign To/Alt+Y" (or press Alt+Y)', async () => {
    toasts = os.watchToasts(app);
    await app.click('xpath=//button[normalize-space()="Assign To/Alt+Y"]', { note: 'Assign To/Alt+Y' });
    await app.sleep(3);
  });

  await test.step('4. Read the message shown', async () => {
    const t = await toastMatching(app, toasts, /select/i, 8000);
    const win = await app.page.locator('ngb-modal-window >> visible=true').allInnerTexts().catch(() => [] as string[]);
    await app.note(`Message: ${t || '(no toast)'} | window: ${win.join(' ').replace(/\s+/g, ' ').slice(0, 200) || '(none)'}`);
    expect(`${t} ${win.join(' ')}`, 'a warning asks to select a bill first').toMatch(/select.{0,40}(bill|row|record|invoice|order)|(bill|row|record|invoice|order).{0,40}select/i);
    const assignOpen = win.some((w) => /Assign Salesperson/i.test(w));
    if (assignOpen) {
      // the sheet allows the window to open "with nothing to assign" (the warning above is still required);
      // it is closed with Esc, never OK, and the checks below prove nothing was saved
      await app.press('Escape', { note: 'Close the window without OK' });
      await app.sleep(1.5);
    }
    expect(await toasts(), 'nothing is saved: no "Record saved successfully" message').not.toMatch(/Record saved successfully/i);
    expect(await salePersons(app), 'Sale Person column unchanged').toEqual(before);
  });

  await os.home(app);
});
