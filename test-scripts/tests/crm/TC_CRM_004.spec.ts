// TC_CRM_004: Update Status on an own bill: Pending -> Delivered, saved with "Record saved successfully"   (P2)
// Source: test-cases/library/crm.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW salesperson ledger QA_Salesman_CRM_004_<time> (group Creditors(Field Staff)), a
// NEW debtor QA_Party_CRM_004_<time> (test mobile 9000000xxx) and ONE credit sale bill of Rs. 100 (2 x QA_Item_Exempt, 0% GST)
// with Home Delivery ticked. Settings: Control Room 4131 'Home Delivery' = Yes (precondition; the fixture puts it back).
// Data notes: the sheet allows "QA Chemist (or QA Billing General)"; the bill is made in QA GST Billing General (os.COMPANY)
// on the live-verified sale bill steps of lib/outstandingSteps.ts (FE_OS_004); the sheet's item "e.g. Dolo 650" is not in the
// QA companies, so the 0% item QA_Item_Exempt is used.
// QUESTION: sales/TC_GRBI_239 cites the list query (backend-and-consumers.md 5.2) as picking only bills with an M.R.
// (mrlinkid > 0). The sheet saves the bill WITHOUT an M.R. and expects it under Pending; the spec follows the sheet.
// QUESTION: the Action icon of the row and the selMR / selStatus controls of the SalesPerson window were never seen live.
// Destructive: saves a ledger, a party and a sale bill and changes that bill's delivery status (only data made here).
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
// ---------------------------------------------------------------- no real messages from a test
// A test never sends a WhatsApp / SMS / OTP / e-mail / campaign message: such requests are aborted in the browser,
// and the test asserts at its end that none of them went out.
const MESSAGE_URL = /whatsapp|wa\.me|send[-_]?sms|bulksms|smstemplate|\/sms\/|(send|check|verify|generate|resend)[-_]?otp|otp[-_/]?(send|verify)|send[-_]?e?mail|\/email\/|campaign|broadcast/i;
type Guard = { tried: () => number; sent: () => number; stop: () => Promise<void> };
async function blockMessages(app: App): Promise<Guard> {
  let tried = 0;
  let sent = 0;
  const onDone = (req: Request) => { if (MESSAGE_URL.test(req.url())) sent++; };
  const handler = async (route: Route) => {
    tried++;
    console.log(`  [no-message guard] ABORTED ${route.request().method()} ${route.request().url().split('?')[0].slice(0, 120)}`);
    await route.abort();
  };
  await app.page.route(MESSAGE_URL, handler);
  app.page.on('requestfinished', onDone);
  return {
    tried: () => tried,
    sent: () => sent,
    stop: async () => {
      app.page.off('requestfinished', onDone);
      await app.page.unroute(MESSAGE_URL, handler).catch(() => undefined);
    },
  };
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

test('Update Status on an own bill: Pending -> Delivered, saved with "Record saved successfully"',
  { tag: ['@TC_CRM_004', '@p2', '@crm', '@home-delivery'] }, async ({ app }) => {
  app.meta({ id: 'TC_CRM_004', createsData: true });
  const salesman = os.freshName('QA_Salesman_CRM_004');
  const party = os.freshName('QA_Party_CRM_004');
  let bill = { no: '', ddate: '' };
  let pendingBefore = 0;
  await app.useCompany(os.COMPANY);
  const guard = await blockMessages(app);
  try {
    await app.ensureSetting('Home Delivery = Yes');
    await createSalesman(app, salesman);   // precondition: a salesperson ledger exists (made for this run)

    await test.step('1-3. Open Sale > Bill, party a QA debtor, add one item (Qty 1); tick "Home Delivery" on the bill; keep Delivery Date = bill date; press F10 / End to save; note the Bill No.', async () => {
      bill = await homeDeliveryBill(app, party, 100);
      expect(bill.no, 'the saved bill has a number').toBeTruthy();
      await app.note(`Bill ${bill.no}, Delivery Date shown on the bill: ${bill.ddate || '(not read)'}`);
    });

    await test.step('4. Open CRM > Home Delivery; with Pending selected find the row with that Invoice No.', async () => {
      await os.home(app);
      await openHomeDelivery(app);
      await expect(statusRadio(app, 'Pending'), 'Pending is selected').toBeChecked();
      pendingBefore = await pendingOrders(app);
      const row = await hdRow(app, bill.no);
      expect(row, `bill ${bill.no} is listed under Pending`).not.toBeNull();
    });

    await test.step('5. Tick its check box, press Alt+Y (Assign To), pick the salesperson in "Assign Salesperson", click OK', async () => {
      await tickBill(app, bill.no);
      await app.press('Alt+y', { note: 'Assign To (Alt+Y)' });
      await app.waitText('Assign Salesperson');
      await chooseInWindow(app, 'selMR', salesman);
      const toasts = os.watchToasts(app);
      await okWindow(app);
      const t = await toastMatching(app, toasts, /Record saved successfully/i);
      expect(t, 'after assigning: message "Record saved successfully"').toMatch(/Record saved successfully/i);
      await app.sleep(2);
      const row = await hdRow(app, bill.no);
      expect(row?.['Sale Person'], 'Sale Person column shows the salesperson').toBe(salesman);
    });

    await test.step('6. Click the Action icon of the row; in "Update Status" set Status = Delivered, keep Date and Time', async () => {
      await app.click(`xpath=(${rowOf(bill.no)}//div[@col-id][contains(translate(@col-id,"ACTION","action"),"action")]//*[self::button or self::a or self::i or self::img or self::span])[1]`,
        { note: 'Action icon of the row' });
      await app.waitText('Update Status');
      await chooseInWindow(app, 'selStatus', 'Delivered');
    });

    await test.step('7. Click OK', async () => {
      const toasts = os.watchToasts(app);
      await okWindow(app);
      const t = await toastMatching(app, toasts, /Record saved successfully/i);
      expect(t, 'after Update Status: message "Record saved successfully"').toMatch(/Record saved successfully/i);
      await app.sleep(2);
      await statusRadio(app, 'Pending').check();
      await app.sleep(3);
      expect(await hdRow(app, bill.no), 'the bill leaves the Pending list').toBeNull();
      expect(await pendingOrders(app), '"Total Pending Orders" goes down by 1').toBe(pendingBefore - 1);
    });

    await test.step('8. Select the Delivered radio and find the bill', async () => {
      await statusRadio(app, 'Delivered').check();
      await app.sleep(3);
      await expect(statusRadio(app, 'Delivered'), 'Delivered is selected').toBeChecked();
      const row = await hdRow(app, bill.no);
      expect(row, 'the bill appears under Delivered').not.toBeNull();
      expect(row!['Status'], 'Status Delivered').toMatch(/^Delivered$/i);
      // the Delivery Date was kept as the bill offered it (= bill date = today)
      expect(dmyOf(row!['Delivery Date'] ?? ''), 'the chosen Delivery Date (bill date, today)').toBe(dmyOf(bill.ddate) || todayDmy());
    });

    await os.home(app);
    expect(guard.sent(), 'no WhatsApp / SMS / OTP / e-mail request left the browser').toBe(0);
  } finally {
    await guard.stop();
  }
});
