// TC_GRBI_240: Dashboard 'Pending Home Deliveries' count goes up on a new delivery bill and down when it is delivered   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Helpers copied from crm/TC_GRBI_244 (written 16-Dec-2026, NOT run): sale bill with M.R. and Home Delivery
// (input[formcontrolname="isHomeDelivery"], M.R. box input#txtmrname - locator crawl 15/16-Oct-2026), item / party creation
// (lib/testData.ensureItem / lib/outstandingSteps.createParty steps), the Home Delivery screen /homedelivery (code KB
// homedelivery.component.ts: radios Pending / Delivered / Counter Delivery / All, row Action -> status window selStatus,
// billDate, fromTime, Save -> DashBoard/saveHomeDelivery). The dashboard tile is clicked by its words as crm/TC_COTH_104.
// QUESTION: the dashboard 'Pending Home Deliveries' tile was never recorded: its count is read as the number next to its
// words (careportal 303096#3, Home_Delivery_v1.0.docx 1.6).
// No real message leaves the browser: WhatsApp / SMS / e-mail / OTP calls are answered inside the browser and the case
// asserts none went out.
// Company: QA Grocery (the sheet's). Settings (put back by the fixture): Home Delivery = Yes (CR 4131, the sheet's), and as
// TC_GRBI_244 for the bill itself: Ask Party in Retail Billing = Ask, MR required? = Yes, Stock Negative allowed = Yes.
// Test data the script makes itself (in place of QA_Party_Debtor): debtor QA_Party_GRBI_240_<time> (fake mobile 9000000xxx),
// item QA_Item_GRBI_240_<time> (rate 100, no stock), M.R. QA_Salesman_1 (made when missing), one credit home-delivery
// bill of 100.00 (deleted at the end).
// Destructive: saves, delivers and deletes one sale bill (QA company only).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---------------------------------------------------------------- no real messages from a test
const MESSAGE_URL = /whatsapp|send[-_]?sms|\/sms\/|(send|check|verify|generate|resend)[-_]?otp|otp[-_/]?(send|verify)|send[-_]?e?mail|\/email\//i;
const blocked = new Set<Request>();
const leaked: string[] = [];
async function blockMessages(app: App): Promise<void> {
  await app.page.route(MESSAGE_URL, async (route) => {
    blocked.add(route.request());
    console.log(`  [no-message guard] BLOCKED ${route.request().method()} ${route.request().url().split('?')[0].slice(0, 120)}`);
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-message-guard"}' });
  });
  app.page.on('requestfinished', (r) => { if (MESSAGE_URL.test(r.url()) && !blocked.has(r)) leaked.push(r.url()); });
}

// ---------------------------------------------------------------- local sale-bill helpers (as crm/TC_GRBI_244)
const ROWCELL = (r: number, col: string) => `xpath=(//div[@row-index="${r}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;
const round2 = (n: number) => Math.round(n * 100) / 100;

async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText().catch(() => '');
  return os.num(t.replace(/^[^:]*:/, ''));
}

async function qtyBox(app: App, r: number): Promise<string> {
  for (const id of [`#txt-unitToEnteredValue-${r}`, `#txt-quantity-${r}`]) {
    if (await app.page.locator(`${id}:visible`).count().catch(() => 0)) return id;
  }
  return `#txt-quantity-${r}`;
}

async function pickItemRow(app: App, r: number, item: string): Promise<void> {
  if (!(await app.page.locator(`#txt-itemLinkID-${r}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: `Open Select Item on row ${r + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Lot window: take the highlighted lot' });
    await app.sleep(2);
  }
  if (await app.page.locator(`#txt-batchLinkID-${r}:focus`).count().catch(() => 0)) {
    await app.press('Enter', { target: `#txt-batchLinkID-${r}`, note: 'M.R.P cell (no lot yet): as offered' });
    await app.sleep(1.5);
  }
  await app.assertVisible(`xpath=//div[@row-index="${r}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Row ${r + 1} is ${item}` });
}

async function qtyRate(app: App, r: number, qty: number, rate?: number): Promise<void> {
  const q = await qtyBox(app, r);
  if (!(await app.page.locator(`${q}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, q.includes('unitTo') ? 'unitToEnteredValue' : 'quantity'), { note: `Qty cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: q });
  await app.fill(q, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'tock', note: 'Stock alert (when shown): Yes' });
  if (await app.page.locator(`#txt-free-${r}:focus`).count().catch(() => 0)) {
    await app.press('Enter', { target: `#txt-free-${r}`, note: 'Free: as the app filled it' });
    await app.sleep(1.5);
  }
  if (rate !== undefined) {
    await app.press('Control+a', { target: `#txt-salePurchaseRate-${r}` });
    await app.fill(`#txt-salePurchaseRate-${r}`, rate, { note: `Rate ${rate}` });
  }
  await app.press('Enter', { target: `#txt-salePurchaseRate-${r}`, optional: true, note: rate !== undefined ? `Rate ${rate}` : 'Rate as offered' });
  await app.sleep(1.5);
}

async function leaveLine(app: App, next: number): Promise<void> {
  await app.click(ROWCELL(next, 'itemLinkID'), { optional: true, note: `Row ${next + 1}: totals are worked out` });
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty row' });
  await app.sleep(1);
}

/** Master > Item (Alt+I) > Create/F2: a NEW item (Unit PCS, the first HSN, a tax category, Company Others, Sale Rate `rate`). */
async function createItem(app: App, name: string, rate: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the tax category' });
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
  await app.fill('#txtratea', rate, { note: `Sale Rate ${rate}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** M.R. of the open bill (Space on the M.R. box opens its list); `mr` is created there (Create/F2) when missing. */
async function pickMR(app: App, mr: string): Promise<void> {
  await app.click('input#txtmrname >> visible=true', { note: 'M.R. box' });
  await app.press('Space', { target: 'input#txtmrname >> visible=true', note: 'M.R. list' });
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', mr, { insideModal: true, note: `Search ${mr}` });
  await app.sleep(2.5);
  const row = `xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${mr}"]`;
  if (!(await app.page.locator(row).count().catch(() => 0))) {
    await app.note(`TEST DATA: M.R. ${mr} is missing in this company: creating it`);
    await app.press('F2', { note: 'Create/F2 in the M.R. list' });
    await app.sleep(2.5);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@type="text" and not(@readonly)][1]', mr, { insideModal: true, note: `M.R. name ${mr}` });
    await app.press('F10', { note: 'Save the M.R.' });
    await app.waitText('Successfully', { note: 'M.R. saved' });
    await app.sleep(2);
    await app.press('Escape', { optional: true, ifText: 'Create', note: 'Close the cleared create window' });
    await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'close', note: 'Are you sure you want to close? Yes' });
    await app.sleep(1.5);
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', mr, { insideModal: true, note: `Search ${mr}` });
    await app.sleep(2.5);
  }
  await app.click(row, { insideModal: true, note: `M.R. ${mr}` });
  await app.press('Enter', { note: `Take ${mr}` });
  await app.sleep(2);
  await app.assertValue('input#txtmrname >> visible=true', mr, { note: `M.R. is ${mr}` });
}

/** In the open 'Select Party' window: Create/F2 a NEW debtor with a fake mobile number 9000000xxx, and pick it. */
async function createCustomer(app: App, party: string): Promise<void> {
  const mobile = `9000000${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', mobile, { insideModal: true, note: `Mobile No. 1: fake number ${mobile}` });
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.pickParty(app, party);
}

const HD = 'input[formcontrolname="isHomeDelivery"]';
async function hdTicked(app: App): Promise<boolean> {
  return app.page.locator(`${HD} >> visible=true`).first().isChecked().catch(() => false);
}

/** Sale > Bill (Alt+N): new party, M.R. `mr`, 1 x `item` at `value`, Home Delivery ticked, F10 (credit). Returns the Bill No. */
async function hdBill(app: App, party: string, item: string, mr: string, value: number): Promise<string> {
  await os.newSaleBill(app);
  await createCustomer(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
  await pickMR(app, mr);
  await pickItemRow(app, 0, item);
  await qtyRate(app, 0, 1, value);
  await leaveLine(app, 1);
  expect(round2(await invoiceValue(app)), `Invoice Value is ${value.toFixed(2)}`).toBe(value);
  if (!(await hdTicked(app))) await app.click(`${HD} >> visible=true`, { note: "Tick 'Home Delivery'" });
  await app.sleep(1.5);
  expect(await hdTicked(app), 'Home Delivery is ticked').toBe(true);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);
  await app.note(`home-delivery bill ${no} for ${party} (${value})`);
  return no;
}

// ---------------------------------------------------------------- local Home Delivery helpers (as crm/TC_GRBI_244; NOT seen live)
/** Dashboard: the pending home delivery count (the number next to the words 'Pending Home Deliver...'). */
async function dashboardPendingHD(app: App): Promise<number> {
  await os.home(app);
  await app.sleep(4);
  const t = await app.page.locator('body').innerText().catch(() => '');
  const m = /Pending\s*Home\s*Deliver(?:y|ies)\s*[:\-]?\s*\(?\s*(\d+)/i.exec(t) || /(\d+)\s*\)?\s*Pending\s*Home\s*Deliver/i.exec(t)
    || /Home\s*Deliver(?:y|ies)[^\n\d]{0,40}(\d+)/i.exec(t);
  expect(m, "the Dashboard shows a 'Pending Home Deliveries' count").toBeTruthy();
  const n = parseInt(m![1], 10);
  await app.note(`Dashboard pending home deliveries: ${n}`);
  return n;
}

async function hdStatus(app: App, s: 'Pending' | 'Delivered' | 'All'): Promise<void> {
  await app.click(`xpath=(//label[normalize-space()="${s}"][not(ancestor::ngb-modal-window)] | //input[@type="radio"][@value="${s}" or following-sibling::*[1][normalize-space()="${s}"]][not(ancestor::ngb-modal-window)])[1]`, { note: `Status ${s}` });
  await app.sleep(4);
}

/** Row-index of bill `no` in the main Home Delivery grid (column InvoiceNumber). */
async function hdIndex(app: App, no: string): Promise<string> {
  const idx = await app.page.evaluate((bill) => {
    const grid = [...document.querySelectorAll('.ag-root-wrapper')].find((g) => !g.closest('ngb-modal-window'));
    const cell = grid ? [...grid.querySelectorAll('[col-id="InvoiceNumber"]')].find((c) => ((c as HTMLElement).innerText || '').trim() === bill) : undefined;
    return cell?.closest('[row-index]')?.getAttribute('row-index') ?? '';
  }, no);
  expect(idx, `bill ${no} is in the Home Delivery list`).not.toBe('');
  return idx;
}

/** Tick bill `no`, open its status window (the row's Action button), status Delivered with `date` / `time`, Save. */
async function hdDeliver(app: App, no: string, date: string, time: string): Promise<string> {
  const idx = await hdIndex(app, no);
  if (!(await app.page.locator(`xpath=//div[@row-index="${idx}"][not(ancestor::ngb-modal-window)][contains(@class,"ag-row-selected")]`).count())) {
    await app.click(`xpath=(//div[@row-index="${idx}"][not(ancestor::ngb-modal-window)]//*[contains(@class,"ag-selection-checkbox") or contains(@class,"ag-checkbox-input")])[1]`, { note: `Tick bill ${no}` });
    await app.sleep(1);
  }
  // QUESTION: 'set status' is taken to be the row's Action button (OpenMRModel(true, row)), as TC_GRBI_244
  await app.click(`xpath=(//div[@row-index="${idx}"][not(ancestor::ngb-modal-window)]//div[@col-id="Action"]//*[self::button or self::a or self::i or self::img or self::span])[1]`, { note: `Status update of bill ${no}` });
  await app.sleep(2);
  const box = 'ngb-modal-window [formcontrolname="selStatus"]';
  await app.assertVisible(box, { note: 'the status window is open' });
  if ((await app.page.locator(box).first().evaluate((e) => e.tagName)) === 'SELECT') {
    await app.select(box, 'Delivered', { insideModal: true, note: 'Status: Delivered' });
  } else {
    await app.click(box, { insideModal: true, note: 'Status' });
    await app.click('xpath=(//ngb-modal-window//*[self::li or self::div[@role="option"] or self::span][normalize-space()="Delivered"])[last()]', { insideModal: true, note: 'Delivered' });
  }
  const d = 'ngb-modal-window input[formcontrolname="billDate"], ngb-modal-window input.mydate';
  await app.press('Control+a', { target: d });
  await app.fill(d, date, { insideModal: true, note: `Date ${date}` });
  await app.press('Tab', { target: d });
  const t = 'ngb-modal-window input[formcontrolname="fromTime"]';
  await app.press('Control+a', { target: t });
  await app.fill(t, time, { insideModal: true, note: `Time ${time}` });
  await app.press('Tab', { target: t });
  const toasts = os.watchToasts(app);
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'Save' });
  await app.sleep(3);
  const said = await toasts();
  await app.note(`Save said: ${said || '(nothing)'}`);
  return said;
}

const p2 = (n: number) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()}`; };
const nowAMPM = () => { const d = new Date(); const h = d.getHours(); return `${h % 12 || 12}:${p2(d.getMinutes())} ${h < 12 ? 'am' : 'pm'}`; };
// ---------------------------------------------------------------- end of the local helpers

const COMPANY = 'QA Grocery';
const MR = 'QA_Salesman_1';

test("Dashboard 'Pending Home Deliveries' count goes up on a new delivery bill and down when it is delivered",
  { tag: ['@TC_GRBI_240', '@p2', '@dashboard', '@home-delivery'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_240', createsData: true });
  const party = os.freshName('QA_Party_GRBI_240');
  const item = os.freshName('QA_Item_GRBI_240');
  let n = 0;
  let no = '';

  try {
    await test.step("Precondition: QA Grocery; Control Room Home Delivery = Yes (CR 4131); M.R. QA_Salesman_1; the test's own item", async () => {
      await app.useCompany(COMPANY);
      await blockMessages(app);
      await app.setSetting('Home Delivery = Yes');
      await app.setSetting('Ask Party in Retail Billing #1 = Ask');
      await app.setSetting('MR required? = Yes');
      await app.setSetting('Stock Negative allowed = Yes');
      await createItem(app, item, 100);
    });

    await test.step("1. Open the Dashboard and note the 'Pending Home Deliveries' count (N)", async () => {
      n = await dashboardPendingHD(app);
    });

    await test.step('2. Sale > Bill (+), party QA_Party_Debtor, M.R. QA_Salesman_1, one item, tick Home Delivery, F10', async () => {
      no = await hdBill(app, party, item, MR, 100);
      expect(no, 'the home-delivery bill is saved (it has a number)').toBeTruthy();
    });

    await test.step('3. Go back to the Dashboard and read the count', async () => {
      // Expected 1: after the new bill the count is N+1
      expect(await dashboardPendingHD(app), `Pending Home Deliveries = ${n} + 1`).toBe(n + 1);
      await app.screenshot('TC_GRBI_240_n_plus_1');
    });

    await test.step("4. Click the 'Pending Home Deliveries' tile", async () => {
      await app.click('xpath=(//*[contains(normalize-space(),"Pending Home Deliver")][not(.//*[contains(normalize-space(),"Pending Home Deliver")])])[1]', { note: 'Dashboard: Pending Home Deliveries' });
      await app.sleep(5);
      await app.screenshot('TC_GRBI_240_home_delivery');
      // Expected 2: the Home Delivery window opens (heading 'Home Delivery')
      expect(new URL(app.page.url()).pathname, 'the Home Delivery screen opens').toMatch(/\/homedelivery/i);
      await expect(app.page.getByText('Home Delivery', { exact: true }).first(), "heading 'Home Delivery'").toBeVisible();
    });

    await test.step('5. In the grid tick the new bill, set status Delivered with date/time, Save', async () => {
      await hdStatus(app, 'Pending');
      const said = await hdDeliver(app, no, today(), nowAMPM());
      expect(said, `bill ${no} set to Delivered: 'Record saved successfully'`).toMatch(/Record saved successfully/i);
    });

    await test.step('6. Go back to the Dashboard and read the count', async () => {
      // Expected 3: after marking Delivered the count returns to N
      expect(await dashboardPendingHD(app), `Pending Home Deliveries is back to ${n}`).toBe(n);
      await app.screenshot('TC_GRBI_240_back_to_n');
      expect(leaked, 'no WhatsApp / SMS / e-mail / OTP was sent').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      if (no) await os.deleteBill(app, no);
      await os.home(app);
    });
  }
});
