// TC_MCAU_067: Purchase Challan with serials converted to Purchase Bill keeps the serials   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml + backend/config/case_details.json (the sheet steps below, word
// for word).
// Test data the script makes itself: the group 'Mobile Setup' when missing; a NEW serial item per run (QA_SamA15_<time>,
// stock 0 when made) instead of 'Samsung A15 8/128'; challan C067<time> with SN-CH1, SN-CH2 and bill M067<time>;
// supplier QA_Supplier_Reg and customer QA_Party_Debtor are created when missing.
// TODO live (no proven spec): Purchase > Challan list / Create (side menu entry 'Challan', F2 as on the bill list), and
// how the 'Pending Challans' window of the bill takes a challan (its row, then Enter / OK). Whether the bill reopens the
// serial window on conversion is UNVERIFIED (sheet): both are handled and the step logs which happened.
// Settings: Parameters wise Inventory = Yes (precondition). Data notes: company QA Mobile Trade. The sale bill of step 7
// is never saved.
// Destructive: saves a purchase challan and a purchase bill and creates an item; all are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as serial from '../../lib/serialSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Mobile Trade';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Used from passed / proven code: os.home / pickParty / createParty / saveBill / deleteBill / watchToasts (FE_OS_*);
// purchaseSteps newPurchaseBill / billHeader / pickItemAt / cellAt / savePurchaseBill / leaveBill / findBill / openBill /
// deleteBill and testData.pickOrCreateSupplier / itemStock (purchase specs, 11-15 Dec-2026).
// Verified live 19/20-Nov-2026 (sales/TC_MCAU_070, TC_MCAU_077, TC_MCAU_084): the purchase serial window opens after Qty
// + Enter and shows 'Generate Auto Items Serial Numbers'; serial cell #paramPredefineConfigLinkid1text-<row> (row 0 has
// the focus, other rows: double-click the cell); its last 'Save' button; the sale serial window 'Avl. Serial No' with
// its row tick boxes and 'Selected Serial No'.
// TODO live (written from not-run specs): Multi Group (masters/TC_MCAU_016: #txtGroupname, #txtserialwise,
// #txtparamname, #parammethod, 'Save Parameter'), the item's Groups box #Groupname and Numbering (TC_MCAU_041), and the
// purchase serial window's MRP / P.Rate / Sale Rate / IMEI / Model Name / Qty / Warranty columns, found below by their
// column heading text (their col-ids are not recorded).
const LAST = 'xpath=(//ngb-modal-window)[last()]';
const GROUP = 'Mobile Setup';
const SUPPLIER = 'QA_Supplier_Reg';
const PARTY = 'QA_Party_Debtor';
const SERIAL = 'paramPredefineConfigLinkid1text';
const GENERATE = /Generate Auto Items? Serial Numbers/i;
const SEND = /whatsapp|sendsms|send-sms|smssend|sendmail|send-mail|sendemail|emailsend/i;
const blockSend = (r: import('@playwright/test').Route) => r.abort();

interface Rates { mrp: number; prate: number; sale: number }
const RATES: Rates = { mrp: 15999, prate: 12000, sale: 14999 };

/** A short Invoice No. no other run uses (the box keeps 16 characters). */
const invNo = (prefix: string) => os.freshName(prefix).replace(/_/g, '').slice(0, 16);

/** Wait until `ok()` is true (every 250 ms, at most `ms`). */
async function until(app: App, ok: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (app.failed) return false;
    if (await ok()) return true;
    await app.page.waitForTimeout(250);
  }
  return ok();
}

/** Text of the open windows ('' when none). */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

/** Master > Item > Create: a serial item linked to group `group` with Numbering Manual; Sale Rate = rate, M.R.P = mrp. */
async function createSerialItem(app: App, name: string, rate = 15000, mrp = 15999, group = GROUP): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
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
  await app.click('#txtcompName', { note: 'Company (agency)' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.click('#Groupname', { note: 'Groups' });
  await app.press('Space', { note: 'Spacebar opens Groups' });
  await app.waitText('Groups');
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${group}"]`, { insideModal: true, note: `Pick ${group}` });
  await app.press('Enter', { optional: true });
  await app.sleep(1.5);
  await app.assertValue('#Groupname', group);
  await app.select('xpath=//label[contains(normalize-space(.),"Numbering")]/following::select[1]', 'Manual', { note: 'Numbering Manual' });
  await app.fill('#txtmrp', mrp, { optional: true, note: `M.R.P ${mrp}` });
  await app.fill('#txtratea', rate, { note: `Sale Rate ${rate} (item master rate)` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Purchase > Bill > Create, party QA_Supplier_Reg (created when missing), today's date, Invoice No. `inv`. */
async function openPurchase(app: App, inv: string, supplier = SUPPLIER): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier, { note: `Party is ${supplier}` });
  await pur.billHeader(app, inv);
}

/** Line `row`: Product = `item` from 'Select Item', Qty `qty` + Enter: the serial (parameter) window opens. */
async function serialLine(app: App, row: number, item: string, qty: number): Promise<void> {
  await pur.pickItemAt(app, row, item);
  await pur.cellAt(app, row, 'quantity', qty);
  await until(app, async () => GENERATE.test(await windows(app)), 10000);
  await app.assertVisible(`xpath=(//ngb-modal-window)[last()]//*[contains(normalize-space(),"Generate Auto")]`, { note: 'The serial (parameter) window is open' });
  await app.sleep(1.5);
}

/** Type serial `sn` in row `row` of the open purchase serial window (verified: row 0 has the focus). */
async function typeSerial(app: App, row: number, sn: string): Promise<void> {
  if (row > 0 || !(await app.page.locator(`#${SERIAL}-${row}:visible`).count())) {
    await app.dblclick(`xpath=(//ngb-modal-window//div[@row-index="${row}"]//div[@col-id="${SERIAL}"])[1]`, { insideModal: true, note: `Serial cell of row ${row + 1}` });
    await app.sleep(0.8);
  }
  await app.fill(`#${SERIAL}-${row}`, sn, { insideModal: true, note: `Row ${row + 1}: serial ${sn}` });
  await app.sleep(0.4);
  await app.press('Enter');
  await app.sleep(1);
}

/** Headings of the last open window's grid. */
async function headings(app: App): Promise<{ col: string; text: string }[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return [];
    return [...m.querySelectorAll('.ag-header-cell[col-id]')].map((h) => ({
      col: h.getAttribute('col-id') || '', text: ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim(),
    }));
  }).catch(() => []);
}

/** col-id of the column whose heading matches `re` in the open window ('' when there is none). */
async function colOf(app: App, re: RegExp): Promise<string> {
  const h = (await headings(app)).find((x) => re.test(x.text));
  return h ? h.col : '';
}

/** Distinct grid rows of the last open window. */
async function rowCount(app: App): Promise<number> {
  if (app.failed) return 0;
  return app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return 0;
    return new Set([...m.querySelectorAll('.ag-center-cols-container [role="row"][row-index]')].map((r) => r.getAttribute('row-index'))).size;
  }).catch(() => 0);
}

/** Text of cell `col` of row `row` in the last open window. */
async function cellText(app: App, row: number, col: string): Promise<string> {
  if (app.failed || !col) return '';
  return (await app.page.locator(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`)
    .innerText({ timeout: 5000 }).catch(() => '')).replace(/\s+/g, ' ').trim();
}

/** Double-click cell `col` of row `row` in the open window, type `value`, Enter. */
async function setCell(app: App, row: number, col: string, value: string | number, what: string): Promise<void> {
  expect(app.failed || !!col, `the serial window has a '${what}' column`).toBe(true);
  await app.dblclick(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { insideModal: true, note: `Row ${row + 1}: ${what}` });
  await app.sleep(0.8);
  const ed = `#${col}-${row}`;
  if (!app.failed && (await app.page.locator(`${ed}:visible`).count())) {
    await app.press('Control+a', { target: ed });
    await app.fill(ed, value, { insideModal: true, note: `Row ${row + 1}: ${what} = ${value}` });
  } else {
    await app.press('Control+a');
    for (const ch of String(value)) await app.press(ch, { note: `Row ${row + 1}: ${what} = ${value}` });
  }
  await app.press('Enter');
  await app.sleep(0.8);
}

/** MRP, P.Rate and Sale Rate of row `row` of the open purchase serial window. */
async function fillRates(app: App, row: number, r: Rates = RATES): Promise<void> {
  await setCell(app, row, await colOf(app, /^M\.?\s?R\.?\s?P/i), r.mrp, 'MRP');
  await setCell(app, row, await colOf(app, /^(P\.?\s?Rate|Pur(chase)?\.?\s?Rate)/i), r.prate, 'P.Rate');
  await setCell(app, row, await colOf(app, /^S(ale)?\.?\s?Rate/i), r.sale, 'Sale Rate');
}

/** Click the last 'Save' of the open serial window (verified). */
async function saveSerialWindow(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'Save the serial window' });
  await app.sleep(2);
}

/** After the serial window: keep the line's rate and discount, then F10 / End Save (lib savePurchaseBill). */
async function saveBill(app: App, row = 0): Promise<void> {
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true, note: 'P.Rate: keep' });
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'Disc: Enter' });
  await app.sleep(1.5);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/** A saved purchase of `serials` (typed one per row, the verified path) of `item`; Invoice No. `inv`. */
async function buySerials(app: App, inv: string, item: string, serials: string[], supplier = SUPPLIER): Promise<void> {
  await openPurchase(app, inv, supplier);
  await serialLine(app, 0, item, serials.length);
  for (const [i, sn] of serials.entries()) await typeSerial(app, i, sn);
  await saveSerialWindow(app);
  await saveBill(app);
  await pur.findBill(app, inv);   // asserts the bill is in the Purchase Bill List
  await os.home(app);
}

/** Lines of `item` on the open bill: [{row, qty, text}]. */
async function linesOf(app: App, item: string): Promise<{ row: number; qty: number; text: string }[]> {
  const out: { row: number; qty: number; text: string }[] = [];
  if (app.failed) return out;
  for (let r = 0; r < 8; r++) {
    const name = await app.page.locator(`xpath=(//div[@row-index="${r}"]//div[@col-id="itemLinkID"])[1]`).innerText({ timeout: 1500 }).catch(() => '');
    if (!name.includes(item)) continue;
    const qty = await app.page.locator(`xpath=(//div[@row-index="${r}"]//div[@col-id="quantity"])[1]`).innerText({ timeout: 1500 }).catch(() => '');
    const text = (await app.page.locator(`xpath=(//div[@row-index="${r}"][.//div[@col-id="itemLinkID"]])[1]`).innerText({ timeout: 1500 }).catch(() => '')).replace(/\s+/g, ' ');
    out.push({ row: r, qty: os.num(qty), text });
  }
  await app.note(`lines of ${item}: ${JSON.stringify(out)}`);
  return out;
}

/** Number shown as the bill's Invoice Value (footer). */
async function invoiceValue(app: App): Promise<number> {
  if (app.failed) return NaN;
  const t = await app.page.locator('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][1]')
    .first().innerText({ timeout: 5000 }).catch(() => '');
  return t ? os.num(t) : NaN;
}

/** Sale > Bill (Alt+N), party QA_Party_Debtor (created when missing), Product = `item`: the serial window 'Avl. Serial No'. */
async function saleSerialWindow(app: App, item: string): Promise<void> {
  await os.newSaleBill(app);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', PARTY, { insideModal: true, note: `Search ${PARTY}` });
  await app.sleep(2.5);
  const there = app.failed ? 1 : await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${PARTY}"]`).count();
  if (there) await os.pickParty(app, PARTY);
  else {
    await app.note(`TEST DATA: ${PARTY} is not in this company: creating it`);
    await os.createParty(app, PARTY);
  }
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.waitText(item);
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems', note: `Pick ${item}` });
  await app.press('Enter', { target: 'input#searchItems >> visible=true', optional: true });
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
}

/** XPath of serial `sn` in the open sale serial window (verified). */
const offered = (sn: string) => `xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="${sn}"]`;
const tick = (sn: string) => `xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="${sn}"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]`;

/** How many rows of the open window show serial `sn`. */
async function timesListed(app: App, sn: string): Promise<number> {
  if (app.failed) return -1;
  return app.page.evaluate((s) => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const m = ms[ms.length - 1];
    if (!m) return 0;
    const rows = new Set<string>();
    m.querySelectorAll('.ag-center-cols-container [role="row"][row-index]').forEach((r) => {
      if ([...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === s)) rows.add(r.getAttribute('row-index') || '');
    });
    return rows.size;
  }, sn).catch(() => 0);
}

/** Leave the open bill without saving and confirm the Invoice No. `inv` is not in the Purchase Bill List. */
async function leaveUnsaved(app: App, inv: string): Promise<void> {
  await pur.leaveBill(app);
  await pur.purchaseBillList(app);
  await app.sleep(2);
  // a company with no purchase bill at all shows 'No Purchase Bill Created Yet' and no search box (live 21-Dec-2026,
  // new QA Computer Hardware): the invoice is then not listed either
  const emptyList = await app.page.getByText('No Purchase Bill Created Yet').first().isVisible().catch(() => false);
  if (emptyList) await app.note('Purchase Bill List: No Purchase Bill Created Yet (no bill in this company)');
  else await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { note: `Search ${inv}` });
  await app.sleep(2.5);
  await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved: the invoice is not in the Purchase Bill List' });
  await os.home(app);
}

/** Clean-up: the purchase bills (so the item has no stock left), then the item (every step tolerant). */
async function dropData(app: App, invs: string[], items: string[]): Promise<void> {
  await os.home(app);
  for (const inv of invs) await pur.deleteBill(app, inv);
  for (const item of items) {
    await os.home(app);
    await app.press('Alt+i', { note: 'Item List (Alt+I)' });
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', item, { optional: true, note: `Search ${item}` });
    await app.sleep(3);
    const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
    await app.click(row, { optional: true, note: `Row ${item}` });
    await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Delete' });
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
    await app.sleep(2);
  }
  await os.home(app);
}

/** Preconditions shared by the serial cases: company, Parameters wise Inventory = Yes, group, a NEW serial item. */
async function serialSetup(app: App, item: string): Promise<void> {
  await app.useCompany(COMPANY);
  await app.ensureSetting('Parameters wise Inventory = Yes');
  await serial.ensureGroup(app);
  await createSerialItem(app, item);
}

/** Text of the 'Pending Challans' window of the open bill ('' when none is open). */
async function pendingText(app: App): Promise<string> {
  const w = await windows(app);
  return /Pending Challan/i.test(w) ? w : '';
}

test('Purchase Challan with serials converted to Purchase Bill keeps the serials',
  { tag: ['@TC_MCAU_067', '@p2', '@purchase', '@serial'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_067', createsData: true });
  const item = os.freshName('QA_SamA15');
  const ch = invNo('C067');
  const inv = invNo('M067');
  const serials = ['SN-CH1', 'SN-CH2'];
  let before: number | null = null;
  let windowOpened = false;
  await app.page.route(SEND, blockSend);
  try {
    await test.step('Preconditions: serial item linked to Mobile Setup; note the item stock', async () => {
      await serialSetup(app, item);
      before = await td.itemStock(app, item);
    });

    await test.step('1. Open Purchase > Challan (+); Party QA_Supplier_Reg', async () => {
      await pur.purchaseMenu(app, 'Challan');
      await app.press('F2', { note: 'Create/F2' });
      await app.sleep(3);
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: keep today' });
      await app.waitText('Select Party');
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
      await pur.billHeader(app, ch);
    });

    await test.step('2. Product Enter -> item, Qty 2, Enter', async () => {
      await serialLine(app, 0, item, 2);
    });

    await test.step('3. In the serial window type SN-CH1, SN-CH2 and rates; Save the window; Save the challan (F10)', async () => {
      for (const [i, sn] of serials.entries()) {
        await typeSerial(app, i, sn);
        await fillRates(app, i, RATES);
      }
      await saveSerialWindow(app);
      await saveBill(app);
      await pur.purchaseMenu(app, 'Challan');
      await app.fill('#SearchBox >> visible=true', ch, { optional: true, note: `Search ${ch}` });
      await app.sleep(2.5);
      await app.assertVisible(`xpath=${pur.listRow(ch)}`, { note: `Challan ${ch} is saved` });
    });

    await test.step('4. Open Purchase > Bill (+), Party QA_Supplier_Reg, pull the pending challan into the bill', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.fill('input[id^="txtentryNo"]', inv, { optional: true, unlessText: 'Pending Challan', note: `Invoice No. ${inv}` });
      await app.press('Enter', { optional: true, unlessText: 'Pending Challan' });
      await app.sleep(1.5);
      await app.press('Enter', { optional: true, unlessText: 'Pending Challan', note: 'Invoice Date: today' });
      await until(app, async () => !!(await pendingText(app)), 8000);
      await app.click(`xpath=(//ngb-modal-window//div[@role="row"][.//*[contains(normalize-space(),"${ch}")]])[1]`, { insideModal: true, note: `Pending challan ${ch}` });
      await app.click(`xpath=((//ngb-modal-window//div[@role="row"][.//*[contains(normalize-space(),"${ch}")]])[1]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]`, { optional: true, insideModal: true, note: 'Tick it (when the list has tick boxes)' });
      await app.press('Enter', { note: 'Take the challan' });
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Select") or contains(normalize-space(),"Done")]', { optional: true, insideModal: true, ifText: 'Pending Challan', note: 'OK (when the window has one)' });
      await app.sleep(3);
      // the bill's own Invoice No. (when the box was skipped by the pending window)
      if (!app.failed && !(await app.page.locator('input[id^="txtentryNo"]').first().inputValue().catch(() => ''))) {
        await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
      }
    });

    await test.step("5. Note whether the serial window opens; read the item's parameter info", async () => {
      windowOpened = GENERATE.test(await windows(app));
      await app.note(`serial window on conversion: ${windowOpened ? 'opened' : 'did not open'}`);
      await app.screenshot('TC_MCAU_067_bill');
      if (windowOpened) {
        for (const sn of serials) await app.assertVisible(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell" and @col-id="${SERIAL}"][normalize-space()="${sn}"]`, { note: `The bill shows ${sn}` });
        await saveSerialWindow(app);
      } else if (!app.failed) {
        for (const sn of serials) {
          expect(await app.page.locator(`xpath=//*[not(ancestor::ngb-modal-window)][normalize-space(text())="${sn}"]`).count(), `The bill shows ${sn}`).toBeGreaterThan(0);
        }
      }
      const lines = await linesOf(app, item);
      if (!app.failed) expect(lines.reduce((s, l) => s + l.qty, 0), 'the bill has the challan\'s Qty 2').toBe(2);
    });

    await test.step('6. Save the bill (F10)', async () => {
      await saveBill(app);
      await pur.findBill(app, inv);
    });

    await test.step('7. Check the stock and the serial list in Sale > Bill', async () => {
      const after = await td.itemStock(app, item);
      if (!app.failed) expect(after, `Stock rises by 2 only once (not 4): ${before} + 2`).toBe((before ?? 0) + 2);
      await saleSerialWindow(app, item);
      for (const sn of serials) await app.assertVisible(offered(sn), { note: `${sn} is in the sale serial list` });
      await os.home(app);
    });

    await test.step('Expected 3: the challan leaves the pending list (a new purchase bill of the same party)', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.sleep(3);
      const pending = await pendingText(app);
      await app.note(`pending window: ${pending ? pending.slice(0, 200) : '(none)'}`);
      if (!app.failed) expect(pending, `challan ${ch} is no longer pending`).not.toContain(ch);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await pur.deleteBill(app, inv);
      await pur.purchaseMenu(app, 'Challan');
      await pur.deleteListRow(app, ch);
      await dropData(app, [], [item]);
    });
    await app.page.unroute(SEND, blockSend).catch(() => undefined);
  }
});
