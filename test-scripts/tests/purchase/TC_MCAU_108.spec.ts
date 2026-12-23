// TC_MCAU_108: Purchase serial window grid: arrow-key navigation works without console errors   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml + backend/config/case_details.json (the sheet steps below, word
// for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used 'Samsung A15 8/128' and only took screenshots of the moves.
// Test data the script makes itself: the group 'Mobile Setup' when missing; a NEW serial item per run (QA_Mobile_A15_<time>)
// for the sheet's 'QA_Mobile_A15'; one serial EXNAV<time> bought first (Invoice M108A<time>) as 'a serial that already
// exists in stock'; supplier QA_Supplier_Reg is created when missing.
// The DevTools Console of the precondition is the page's console: every console 'error' message and every uncaught page
// error from step 1 on is collected and must be none.
// Settings: Parameters wise Inventory = Yes (precondition). Data notes: company QA Mobile Trade. Read only for the test
// bill (closed without saving).
// Destructive: saves the precondition purchase and creates an item; both are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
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

/** The focused cell of the open serial window: its row-index and col-id ('' when none). */
async function focusAt(app: App): Promise<{ row: string; col: string }> {
  if (app.failed) return { row: '', col: '' };
  return app.page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    let cell = a?.closest('.ag-cell[col-id]') as HTMLElement | null;
    if (!cell) {
      const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
      cell = (ms[ms.length - 1]?.querySelector('.ag-cell-focus[col-id]') as HTMLElement | null) ?? null;
    }
    const m = /^(.*)-(\d+)$/.exec(a?.id || '');
    return {
      row: cell?.closest('[row-index]')?.getAttribute('row-index') ?? (m ? m[2] : ''),
      col: cell?.getAttribute('col-id') ?? (m ? m[1] : ''),
    };
  }).catch(() => ({ row: '', col: '' }));
}

test('Purchase serial window grid: arrow-key navigation works without console errors',
  { tag: ['@TC_MCAU_108', '@p3', '@purchase', '@serial'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_108', createsData: true });
  const item = os.freshName('QA_Mobile_A15');
  const first = invNo('M108A');
  const inv = invNo('M108B');
  const existing = `EXNAV${String(Date.now()).slice(-8)}`;
  const errors: string[] = [];
  const onConsole = (m: import('@playwright/test').ConsoleMessage) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); };
  const onPageError = (e: Error) => errors.push(`${e.name}: ${e.message}`.slice(0, 200));
  try {
    await test.step('Preconditions: QA_Mobile_A15 linked to Mobile Setup (Manual numbering); a serial of it already in stock', async () => {
      await serialSetup(app, item);
      await buySerials(app, first, item, [existing]);
      app.page.on('console', onConsole);
      app.page.on('pageerror', onPageError);
    });

    await test.step('1. Purchase > Bill: party QA_Supplier_Reg, Product QA_Mobile_A15, Qty 2, Enter (serial window opens)', async () => {
      await openPurchase(app, inv);
      await serialLine(app, 0, item, 2);
    });

    const path: string[] = [];
    await test.step('2. In row 1 type serial QA-NAV-01 in Item Serial Number and press Enter', async () => {
      await app.fill(`#${SERIAL}-0`, 'QA-NAV-01', { insideModal: true, note: 'Row 1: serial QA-NAV-01' });
      await app.press('Enter');
      await app.sleep(1);
      const f = await focusAt(app);
      path.push(`${f.row}:${f.col}`);
      if (!app.failed) {
        expect(f.row, 'Enter on the serial stays on row 1').toBe('0');
        expect(f.col, 'Enter moves to the next cell of the row').not.toBe(SERIAL);
      }
    });

    await test.step('3. Keep pressing Enter through IMEI, MRP, Sale Rate cells; note where the cursor goes', async () => {
      for (let i = 0; i < 15 && !app.failed; i++) {
        const now = await focusAt(app);
        if (now.row === '1') break;
        await app.press('Enter');
        await app.sleep(0.6);
        const f = await focusAt(app);
        path.push(`${f.row}:${f.col}`);
      }
      await app.note(`cursor path (row:col): ${path.join(' -> ')}`);
      if (!app.failed) {
        const rows = path.map((p) => p.split(':')[0]);
        const firstRow2 = rows.indexOf('1');
        expect(firstRow2, 'Enter reaches the next row after the cells of row 1').toBeGreaterThan(0);
        expect(rows.slice(0, firstRow2).every((r) => r === '0'), 'Enter moves cell by cell along row 1 first').toBe(true);
        expect(new Set(path.slice(0, firstRow2).map((p) => p.split(':')[1])).size, 'Enter moves to a new cell each time').toBe(firstRow2);
      }
    });

    await test.step('4. Use Arrow Up / Down / Left / Right across the cells of rows 1 and 2', async () => {
      const moves: [string, (a: { row: string; col: string }, b: { row: string; col: string }) => boolean, string][] = [
        ['ArrowUp', (a, b) => a.row === '1' && b.row === '0', 'Arrow Up moves from row 2 to row 1'],
        ['ArrowDown', (a, b) => a.row === '0' && b.row === '1', 'Arrow Down moves from row 1 to row 2'],
        ['ArrowRight', (a, b) => a.row === b.row && a.col !== b.col, 'Arrow Right moves to another cell of the row'],
        ['ArrowLeft', (a, b) => a.row === b.row && a.col !== b.col, 'Arrow Left moves to another cell of the row'],
      ];
      for (const [key, ok, what] of moves) {
        const a = await focusAt(app);
        await app.press(key, { note: key });
        await app.sleep(0.6);
        const b = await focusAt(app);
        await app.note(`${key}: ${a.row}:${a.col} -> ${b.row}:${b.col}`);
        if (!app.failed) expect(ok(a, b), what).toBe(true);
      }
    });

    const toasts = os.watchToasts(app);
    let said = '';
    await test.step('5. Type a serial that already exists in stock in row 2 and press Enter', async () => {
      await typeSerial(app, 1, existing);
      await until(app, async () => /Duplicate Serial/i.test(`${await toasts()} ${await windows(app)}`), 6000);
      said = `${await toasts()} | ${await windows(app)}`;
      await app.note(`the app said: ${said.slice(0, 300)}`);
      if (!app.failed) {
        await app.screenshot('TC_MCAU_108');
        expect(said, "an existing serial gives alert 'Duplicate Serial'").toMatch(/Duplicate Serial/i);
        await app.click(`${LAST}//button[normalize-space()="OK" or normalize-space()="Ok"]`, { optional: true, insideModal: true, note: 'OK on the alert' });
        await app.sleep(1);
        const f = await focusAt(app);
        expect(`${f.row}:${f.col}`, 'focus returns to that cell (row 2 serial)').toBe(`1:${SERIAL}`);
      }
    });

    await test.step('6. Watch the Console for red errors', async () => {
      await app.note(`console errors: ${errors.length ? errors.join(' || ') : '(none)'}`);
      expect(errors, 'no TypeError or other red error in the Console').toEqual([]);
    });

    await test.step('7. Esc to close the window; Esc and Yes to close the bill without saving', async () => {
      await app.press('Escape', { note: 'Esc closes the serial window' });
      await app.sleep(1.5);
      await leaveUnsaved(app, inv);
    });
  } finally {
    app.page.off('console', onConsole);
    app.page.off('pageerror', onPageError);
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await dropData(app, [first], [item]);
    });
  }
});
