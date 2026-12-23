// TC_MCAU_098: Parameter-wise report export to Excel and PDF (no sharing)   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no robot steps) + backend/config/case_details.json
// (the sheet steps below, word for word). Data notes: company QA Mobile Trade.
// Test data the script makes itself (helpers of purchase/TC_MCAU_048, copied; no lib file changed): the Serial No Wise
// group 'Mobile Setup' when the company has none, a NEW serial item QA_SamA15_<time> in it (Numbering Manual), and one
// saved purchase bill of 2 serials of it today (fresh Invoice No. and serials). The clean-up deletes the bill and the item.
// Settings: Parameters wise Inventory = Yes (precondition, locked Yes in QA Mobile Trade; ensured, put back if changed).
// The sheet's stock (QA_Mobile_Param Black/128GB 2, Blue/256GB 3, from TC_MCAU_095) is replaced by the test's own item:
// its closing on screen must be 2 (the 2 serials bought), and the files must show the same rows, column headers and
// closing quantities as the screen.
// No sharing: WhatsApp / e-mail / Drive requests are answered inside the browser and counted; the case asserts none.
// TODO live (sheet: UNVERIFIED): whether the export buttons sit behind a menu (three lines) or are direct icons - the
// direct icons are tried by title (lib/outstandingReportSteps.exportReport).
// Destructive: saves an item and a purchase bill (and the group when missing) in QA Mobile Trade; the clean-up deletes the
// bill and the item.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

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

/** Side-menu search (TC_MCAU_016): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(1.5);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** Serial No Wise group `name` (extra titles `titles`, Sale Warranty Period `warranty`): created when missing. */
async function ensureGroup(app: App, name = GROUP, titles = ['IMEI Number', 'Model Name'], warranty = 12): Promise<void> {
  await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
  await app.waitText('Multi Group');
  await app.fill('input[placeholder="Search here.."]', name, { optional: true, note: `Search ${name}` });
  await app.sleep(2.5);
  if (app.failed || (await app.page.locator(`xpath=//div[@role="row"]//div[normalize-space()="${name}"]`).count())) {
    await app.note(`TEST DATA: group ${name} is there`);
    await os.home(app);
    return;
  }
  await app.note(`TEST DATA: group ${name} is missing in this company: creating it`);
  await app.press('F2', { note: 'Create Multi Group' });
  await app.fill('#txtGroupname', name, { note: `Group Name ${name}` });
  await app.click('#txtserialwise', { note: 'Serial No. Wise' });
  await app.sleep(1.5);
  for (const title of titles) {
    await app.fill('#txtparamname', title, { note: `Title ${title}` });
    await app.select('#parammethod', 'Manual');
    await app.clickText('Save Parameter');
    await app.click('#btnOk', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
  await app.fill('xpath=//label[contains(normalize-space(),"Sale Warranty Period")]/following::input[1]', String(warranty), { note: `Sale Warranty Period ${warranty}` });
  await app.press('F10', { note: 'Save the group' });
  await app.waitText('Record Saved Successfully');
  await os.home(app);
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
const serialOffered = (sn: string) => `xpath=//ngb-modal-window//div[@role="row"]//*[normalize-space(text())="${sn}"]`;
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
  await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { note: `Search ${inv}` });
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
  await ensureGroup(app);
  await createSerialItem(app, item);
}


// ---------------------------------------------------------------- local report steps (no lib file is changed)
// Menu path Report > 'Combined Report' > 'Inventory Report' head: purchase/TC_CPUR_111. The grid is read by its HEADER
// TEXT with lib/outstandingReportSteps.readGrid (scrolls right so every column is drawn).
// TODO live: report/stock-parameter and report/stock-dump were never recorded: their filter is the PendingChallanReport
// filter reused (backend/knowledge/inventory.yaml), so group / store are chosen in the drop-down that offers them and
// OK / Show is pressed when the screen has one; the result columns are named by the server (Attribute<n> renamed to the
// parameter names, stockSummary-parameter.component.ts:317-331).
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField")][not(ancestor::ngb-modal-window)] >> visible=true';

/** Report (side menu): the 'Combined Report' window opens. */
async function combinedReport(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report (side menu)' });
  await app.waitText('Combined Report');
  await app.sleep(1);
}

/** In the 'Combined Report' window: the 'Inventory Report' head -> `entry`. */
async function reportEntry(app: App, entry: string): Promise<void> {
  await app.clickText('Inventory Report', { note: "'Inventory Report' head" });
  await app.sleep(1.5);
  await app.click(`xpath=(//*[normalize-space(text())="${entry}"])[1]`, { note: entry });
  await app.sleep(4);
}

/** Report > 'Combined Report' > 'Inventory Report' > `entry`. */
async function inventoryReport(app: App, entry: string): Promise<void> {
  await combinedReport(app);
  await reportEntry(app, entry);
}

/** Is `option` offered by a drop-down of the screen? */
async function offered(app: App, option: string): Promise<boolean> {
  if (app.failed) return true;
  return (await app.page.locator(`xpath=//select[option[normalize-space()="${option}"]]`).count()) > 0;
}

/** Choose `option` in the drop-down that offers it (group / store); missing test data -> BLOCKED (environment). */
async function choose(app: App, option: string, what: string): Promise<void> {
  bc.needData(await offered(app, option), `${what} '${option}' in the report's drop-down`);
  await app.select(`xpath=(//select[option[normalize-space()="${option}"]])[1]`, option, { note: `${what}: ${option}` });
  await app.sleep(3);
}

/** OK / Show of the report filter, when the screen has one. */
async function show(app: App): Promise<void> {
  await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Show" or normalize-space()="F10 Ok"][not(ancestor::ngb-modal-window)])[last()]',
    { optional: true, note: 'OK / Show (when the filter has one)' });
  await app.sleep(4);
}

/** Type `text` in the report's search box. */
async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(3);
}

/** A cell of a report row by its header caption (starts-with, letter case ignored). */
function cell(r: osr.GridRow | undefined, ...names: string[]): string {
  if (!r) return '';
  for (const n of names) {
    const k = Object.keys(r).find((h) => !h.startsWith('col:') && h.toLowerCase().replace(/\s+/g, ' ').startsWith(n.toLowerCase()));
    if (k) return r[k];
  }
  return '';
}
const isTotal = (r: osr.GridRow) => /grand\s*total|^\s*total\s*$/i.test(Object.values(r).join(' | ').slice(0, 80));
/** Data rows (Grand Total left out). */
const dataRows = (g: osr.Grid) => g.rows.filter((r) => !isTotal(r));
/** Data rows that name `item` in a cell. */
const rowsOf = (g: osr.Grid, item: string) => dataRows(g).filter((r) => Object.entries(r).some(([k, v]) => !k.startsWith('col:') && v.trim() === item));
const closingOf = (r: osr.GridRow | undefined) => os.num(cell(r, 'Closing Qty', 'Cl. Qty', 'Cl Qty', 'Closing', 'Balance'));
/** Rows of the variant color / size. */
const variant = (rows: osr.GridRow[], color: string, size: string) => rows.filter((r) => cell(r, 'Color', 'Colour') === color && cell(r, 'Size') === size);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The report grid as shown now (logged). */
async function readReport(app: App, label: string): Promise<osr.Grid> {
  if (app.failed) return { heads: [], rows: [] };
  const g = await osr.readGrid(app);
  await app.note(`${label}: heads ${JSON.stringify(g.heads)}; ${g.rows.length} rows: ${JSON.stringify(g.rows.slice(0, 12)).slice(0, 1500)}`);
  return g;
}

/** Toasts that read like an error. */
const ERROR_TOAST = /error|went wrong|failed|exception|not found/i;

// ---------------------------------------------------------------- no real messages from a test
// A test never sends a real WhatsApp / SMS / e-mail: such requests are answered inside the browser and never leave it,
// and every one of them is counted (the case asserts none was even tried).
const MESSAGE_URL = /whatsapp|send[-_]?sms|\/sms\/|(send|check|verify|generate|resend)[-_]?otp|otp[-_/]?(send|verify)|send[-_]?e?mail|\/email\/|drive\.google|googleapis\.com\/upload/i;
const messageTries: string[] = [];
async function blockMessages(app: App): Promise<void> {
  const p = app.page as unknown as { __qaNoMessages06?: boolean };
  if (p.__qaNoMessages06) return;
  p.__qaNoMessages06 = true;
  await app.page.route(MESSAGE_URL, async (route) => {
    messageTries.push(route.request().url().split('?')[0].slice(0, 120));
    console.log(`  [no-message guard] BLOCKED ${route.request().method()} ${route.request().url().split('?')[0].slice(0, 120)}`);
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"blocked_by":"qa-no-message-guard"}' });
  });
}

const COMPANY = 'QA Mobile Trade';
const monthStart = () => { const t = today(); return dmy(new Date(t.getFullYear(), t.getMonth(), 1)); };
const itemsIn = (g: osr.Grid) => [...new Set(dataRows(g).map((r) => cell(r, 'Product', 'Item')).filter((x) => /\S/.test(x)))];

/** Store = Main Store when the report offers a store drop-down (sheet: UNVERIFIED whether this type has one). */
async function mainStore(app: App): Promise<void> {
  await app.select('xpath=(//select[option[normalize-space()="Main Store"]])[1]', 'Main Store', { optional: true, note: 'Store: Main Store (when offered)' });
  await app.sleep(1.5);
}

const PARAM_REPORT = 'Stock Summary Parameter wise';
const TITLE = 'Stock Summary : Parameter-Wise';
const numbers = (t: string) => (t.replace(/,/g, '').match(/-?\d+(\.\d+)?/g) || []).map(Number);

/** The file `text` shows the screen grid `g`: item names, every column header, the test item's closing 2, the total. */
function sameData(text: string, g: osr.Grid, item: string, what: string): void {
  const lower = text.toLowerCase();
  for (const n of itemsIn(g)) expect.soft(text, `${what}: row of ${n} is in the file`).toContain(n);
  for (const h of g.heads) expect.soft(lower, `${what}: column '${h}' is in the file`).toContain(h.toLowerCase());
  const line = text.split(/\r?\n/).find((l) => l.includes(item)) ?? '';
  expect.soft(numbers(line).includes(2), `${what}: the line of ${item} shows its closing qty 2`).toBe(true);
  const total = g.rows.find(isTotal);
  if (total) expect.soft(numbers(text).some((n) => Math.abs(n - closingOf(total)) < 0.005), `${what}: the closing total ${closingOf(total)} is in the file`).toBe(true);
}

test('Parameter-wise report export to Excel and PDF (no sharing)',
  { tag: ['@TC_MCAU_098', '@p3', '@reports', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_098', createsData: true });
  const item = os.freshName('QA_SamA15');
  const inv = invNo('M098');
  const sns = [1, 2].map((i) => `${os.freshName('QS98').replace(/_/g, '')}${i}`);
  let toasts: () => Promise<string> = async () => '';
  let g: osr.Grid = { heads: [], rows: [] };
  let xlsx = '';
  let pdf = '';
  let made = false;

  try {
    await test.step("Preconditions: Parameters wise Inventory = Yes; a stocked item of group 'Mobile Setup'", async () => {
      await app.useCompany(COMPANY);
      await blockMessages(app);
      made = true;
      await serialSetup(app, item);
      await buySerials(app, inv, item, sns);
    });

    await test.step('1. Open Report > Inventory > Stock Summary Parameter wise; select the group, Main Store and the date range', async () => {
      toasts = os.watchToasts(app);
      await inventoryReport(app, PARAM_REPORT);
      await choose(app, GROUP, 'Group');
      await mainStore(app);
      await osr.reportDates(app, monthStart(), dmy(today()));
      await show(app);
    });

    await test.step('2. Note the rows and the closing total shown on screen', async () => {
      g = await readReport(app, `Stock Summary Parameter wise, ${GROUP}`);
      await app.screenshot('TC_MCAU_098_screen');
      if (!app.failed) expect(sum(rowsOf(g, item).map(closingOf)), `${item}: closing 2 (the 2 serials bought by the test)`).toBe(2);
    });

    await test.step('3. Click the export menu and choose Export Excel', async () => {
      xlsx = await osr.exportReport(app, 'Excel');
    });

    await test.step('4. Open the downloaded .xlsx and compare the rows and closing quantities with the screen', async () => {
      bc.guard(app);
      expect(xlsx, 'an .xlsx file downloads').toMatch(/\.xlsx$/i);
      sameData(osr.fileText(xlsx), g, item, 'Excel');
      expect(test.info().errors, 'the .xlsx has the same rows, parameter columns and closing quantities as on screen').toHaveLength(0);
    });

    await test.step('5. Back on the report, choose Export PDF', async () => {
      pdf = await osr.exportReport(app, 'PDF');
    });

    await test.step('6. Open the downloaded PDF and compare the rows, the title and the closing quantities', async () => {
      bc.guard(app);
      expect(pdf, 'a PDF downloads').toMatch(/\.pdf$/i);
      const text = osr.fileText(pdf);
      expect.soft(text.replace(/\s+/g, ' '), `the PDF title is '${TITLE}'`).toContain(TITLE);
      sameData(text, g, item, 'PDF');
      expect(test.info().errors, `a PDF downloads with title '${TITLE}' and the same rows`).toHaveLength(0);
    });

    await test.step('7. Do not click WhatsApp, Email or Drive', async () => {
      bc.guard(app);
      expect.soft(await toasts(), 'no error toast').not.toMatch(ERROR_TOAST);
      expect.soft(messageTries, 'nothing is shared (no WhatsApp / Email / Drive request)').toEqual([]);
      expect(test.info().errors, 'no error toast; nothing is shared').toHaveLength(0);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (made) await dropData(app, [inv], [item]);
    });
  }
});
