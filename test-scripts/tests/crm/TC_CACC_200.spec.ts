// TC_CACC_200: Loyalty points earned on a sale are shown on the next bill of the customer   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (title, priority) + backend/config/case_details.json (the sheet
// steps below, word for word). Company QA Garment.
// Test data the script makes itself: a NEW customer QA_Cust_CACC_200_<time> (test mobile 9000000xxx), the item
// QA_Item_Loyalty (created if missing: lib/testData.ensureItem) and ONE credit sale bill of Rs. 1,000 (1 x 1,000; QA Garment is
// GST-unregistered, so no tax). Precondition setup: Loyalty Management = Yes (the fixture puts it back) and the loyalty setup
// Bill Amount / Fraction (asserted) with Rs. 100 = Point 7 (set when different, and put back in the finally block).
// Expected value derived from the sheet: 1000 / 100 x 7 = 70 points.
// QUESTION: where "Loyalty Point Earned" and the customer's point balance show on the bill is UNVERIFIED (OneDrive
// Loyalty_Program_v1.0.docx#3.4 only); both are read from the bill's text by their words. The earned points are read on the
// bill before F10 and from the save messages.
// QUESTION: the garments sale bill is assumed to ask the party in 'Select Party' (as lib/outstandingSteps.newSaleBill).
// Destructive: saves a party, an item (if missing) and a sale bill (only data made here); may change the loyalty Rs./Point
// and puts them back.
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
// ---------------------------------------------------------------- local helpers (Loyalty Setup)
// Screen: CRM > Loyalty Management System -> /crm/loyalty/create-loyalty, h1 "Loyalty Setup" (seen live 09-Oct-2026 on a
// garments company: ai-projects e2e/specs/crm-module.md, pages/crm/loyalty_setup.py). Labelled textboxes / comboboxes
// Point Apply on, Point Redeem Rate, Point Round Off, Point Calculation Method, Rs., Point, Minimum Amount, Minimum Points
// Required, Maximum Points Avail, OTP Required; buttons "F10 Save" (no setup yet) / "F10 Update", "Esc Close", "Back".
// The Rs. box has a decimal input mask: fill('') and Ctrl+A + Backspace leave the value; Backspace key by key empties it.
// Toast texts are lower case in the DOM (capitalised by CSS): compared case-blind.
const LOYALTY = 'Loyalty Management System';
const UPDATED = /Record Updated Successfully/i;
const SAVED = /Record Saved Successfully/i;
const MISSING = /Please Enter The Required Details!?/i;
const textbox = (app: App, label: string) => app.page.getByRole('textbox', { name: label, exact: true });
const updateBtn = (app: App) => app.page.getByRole('button', { name: 'F10 Update' });
const saveBtn = (app: App) => app.page.getByRole('button', { name: 'F10 Save' });

/** CRM > Loyalty Management System; `loaded`: wait until the saved setup is shown (button "F10 Update", Point filled). */
async function openLoyalty(app: App, loaded = true): Promise<void> {
  await openCrmEntry(app, LOYALTY);
  await expect(heading(app, 'Loyalty Setup'), 'Loyalty opens with heading "Loyalty Setup"').toBeVisible({ timeout: 60000 });
  if (loaded) {
    await expect(updateBtn(app), 'the button reads "F10 Update" (a setup exists)').toBeVisible({ timeout: 60000 });
    await expect(textbox(app, 'Point'), 'the saved Point is shown').not.toHaveValue('', { timeout: 60000 });
  }
  await app.sleep(1);
}

/** Dashboard, then CRM > Loyalty Management System again (the menu does not reload an open screen). */
async function reopenLoyalty(app: App): Promise<void> {
  await os.home(app);
  await openLoyalty(app);
}

const earning = async (app: App) => ({
  rs: (await textbox(app, 'Rs.').inputValue()).trim(),
  point: (await textbox(app, 'Point').inputValue()).trim(),
});

/** Value of a labelled box: a combobox shows its selected option's text, a textbox its value. */
async function boxValue(app: App, label: string): Promise<string> {
  const cb = app.page.getByRole('combobox', { name: label, exact: true }).first();
  if (await cb.count()) {
    return (await cb.evaluate((e) => (e instanceof HTMLSelectElement ? e.selectedOptions[0]?.text ?? '' : (e as HTMLInputElement).value ?? (e as HTMLElement).innerText))).trim();
  }
  return (await textbox(app, label).inputValue()).trim();
}

/** Set a labelled box: a <select> combobox by option text, else the textbox is filled. Fails when neither exists. */
async function setBox(app: App, label: string, value: string): Promise<void> {
  const cb = app.page.getByRole('combobox', { name: label, exact: true }).first();
  if (await cb.count()) {
    await cb.selectOption({ label: value });
  } else {
    const tb = textbox(app, label);
    await expect(tb, `the "${label}" box is on the screen`).toBeVisible();
    await tb.fill(value);
  }
  await app.note(`${label} = ${value}`);
  await app.sleep(0.5);
  const now = await boxValue(app, label);
  // a decimal mask may show 100 as '100.00': numbers are compared as numbers
  if (/^\d+(\.\d+)?$/.test(value) && /^\d+(\.\d+)?$/.test(now)) expect(Number(now), `${label} shows ${value}`).toBe(Number(value));
  else expect(now, `${label} shows ${value}`).toBe(value);
}

/** Click in a box, End, then Backspace once per character until it is empty (the sheet's way). */
async function emptyKeyByKey(app: App, label: string): Promise<void> {
  const tb = textbox(app, label);
  await tb.click();
  await app.page.keyboard.press('End');
  for (let i = (await tb.inputValue()).length; i > 0; i--) await app.page.keyboard.press('Backspace');
  await expect(tb, `${label} is empty`).toHaveValue('');
}

/** Esc Close (or Esc) -> "Are you sure you want to close?" -> Yes: leave the screen without saving. */
async function closeLoyaltyNoSave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc Close' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(2);
}

const ITEM = 'QA_Item_Loyalty';

/** First number after the words `re` in the visible page text (null when the words are not there). */
async function numberAfter(app: App, re: RegExp): Promise<number | null> {
  const body = (await app.page.innerText('body').catch(() => '')).replace(/\s+/g, ' ');
  const m = new RegExp(`${re.source}\\s*:?\\s*(-?[\\d,]+(?:\\.\\d+)?)`, 'i').exec(body);
  return m ? parseFloat(m[m.length - 1].replace(/,/g, '')) : null;
}

/** Line 1 of the open bill: Select Item (Space), search `item`, take it, Qty `qty`, Rate `rate` (sales/TC_GRBI_235 steps). */
async function itemLine(app: App, item: string, qty: number, rate: number): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  const q = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count()) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
  await app.press('Control+a', { target: q });
  await app.fill(q, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'tock', note: 'Stock alert (new item, no stock): Yes' });
  if (await app.page.locator('#txt-free-0:focus').count()) {
    await app.press('Enter', { target: '#txt-free-0', note: 'Free: as offered' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc 1 % empty' });
  await app.sleep(1.5);
}

test('Loyalty points earned on a sale are shown on the next bill of the customer',
  { tag: ['@TC_CACC_200', '@p2', '@crm', '@loyalty', '@calculation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_200', createsData: true });
  const party = os.freshName('QA_Cust_CACC_200');
  const amount = 1000;
  const expectedPoints = (amount / 100) * 7;   // the sheet: 1000 / 100 x 7 = 70
  let orig = { rs: '', point: '' };
  let setupChanged = false;
  await app.useCompany('QA Garment');
  const guard = await blockMessages(app);
  try {
    // ---- preconditions: Loyalty Management = Yes; setup Bill Amount, Rs. 100 = Point 7, Fraction; the item
    await app.ensureSetting('Loyalty Management = Yes');
    await os.home(app);
    await openLoyalty(app);
    expect(await boxValue(app, 'Point Apply on'), 'setup: Point Apply on Bill Amount').toBe('Bill Amount');
    expect(await boxValue(app, 'Point Calculation Method'), 'setup: Point Calculation Method Fraction').toBe('Fraction');
    orig = await earning(app);
    if (Number(orig.rs) !== 100 || Number(orig.point) !== 7) {
      await setBox(app, 'Rs.', '100');
      await setBox(app, 'Point', '7');
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'F10 Update: Rs. 100 = Point 7 for this case' });
      setupChanged = true;
      expect(await toastMatching(app, toasts, UPDATED), 'setup Rs. 100 = Point 7 saved').toMatch(UPDATED);
    } else {
      await closeLoyaltyNoSave(app);
    }
    await td.ensureItem(app, ITEM);
    await os.home(app);

    let earned: number | null = null;
    await test.step('1. Open Sale > Bill and select the QA_ customer', async () => {
      await os.newSaleBill(app);
      await createCustomer(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('2. Add items for a bill amount of 1000; press F10 / End', async () => {
      await itemLine(app, ITEM, 1, amount);
      await app.assertVisible(`xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]`,
        { note: `Invoice Value ${amount.toFixed(2)}` });
      earned = await numberAfter(app, /Loyalty Points? Earned/);
      const toasts = os.watchToasts(app);
      await os.saveBill(app);
      if (earned === null) {
        const t = await toasts();
        const m = /Loyalty Points? Earned\s*:?\s*([\d.]+)/i.exec(t);
        earned = m ? parseFloat(m[1]) : null;
      }
    });

    await test.step('3. Read "Loyalty Point Earned" on the bill', async () => {
      expect(earned, '"Loyalty Point Earned" is shown on the bill').not.toBeNull();
      expect(earned, 'Points earned = 1000 / 100 x 7 = 70').toBe(expectedPoints);
    });

    await test.step('4. Open a new Sale > Bill for the same customer', async () => {
      await os.newSaleBill(app);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
      await app.sleep(2);
    });

    await test.step("5. Read the customer's point balance", async () => {
      const bal = await numberAfter(app, /(?:Loyalty\s*)?(?:Points?\s*(?:Balance|Available)|(?:Balance|Available)\s*(?:Loyalty\s*)?Points?)/);
      await app.screenshot('TC_CACC_200_next_bill');
      expect(bal, "the customer's point balance is shown on the next bill").not.toBeNull();
      expect(bal, 'The next bill shows a balance of 70 points').toBe(expectedPoints);
      await os.home(app);   // the second bill is closed without saving
    });

    expect(guard.sent(), 'no SMS / WhatsApp / OTP / e-mail request left the browser').toBe(0);
  } finally {
    await guard.stop();
    if (setupChanged && orig.rs) {
      // put the setup's Rs. / Point back even after a failure (app steps do nothing after one, so plain page calls)
      try {
        await app.page.goto(`${settings.BASE_URL}/crm/loyalty/create-loyalty`, { waitUntil: 'domcontentloaded' });
        await updateBtn(app).waitFor({ state: 'visible', timeout: 60000 });
        await textbox(app, 'Rs.').fill(orig.rs);
        await textbox(app, 'Point').fill(orig.point);
        await updateBtn(app).click();
        await app.page.waitForTimeout(4000);
        console.log(`  TC_CACC_200: loyalty setup put back to Rs. ${orig.rs} = Point ${orig.point}`);
      } catch (e) {
        console.log(`  TC_CACC_200: PUT BACK FAILED - set loyalty Rs. ${orig.rs} = Point ${orig.point} back by hand (${String(e).slice(0, 120)})`);
      }
    }
  }
});
