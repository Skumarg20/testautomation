/**
 * Purchase steps shared by the specs written from "Ten Points Test Cases.xlsx" (reviewer column
 * "Validated Manual Test Steps", 11-Dec-2026). Each function is one manual step of that sheet, built only from
 * app.* steps, so the step log, the clean-up rules and the settings put-back work as in every other spec.
 *
 * Selectors come from specs of the same screens (purchase/TC_CPUR_075, TC_CPUR_088, TC_CHEM_052, TC_GRBI_031)
 * and backend/knowledge/purchase.yaml.
 */
import { render } from './render';
import type { App } from './app';
import { home as osHome, watchToasts } from './outstandingSteps';

const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOW = 'abcdefghijklmnopqrstuvwxyz';
/** XPath test: the element's text equals `text`, letter case ignored (the sheet writes QA_SUPPLIER, the ledger may be QA_Supplier). */
export const sameText = (text: string) => `translate(normalize-space(.),"${LOW}","${UP}")="${text.toUpperCase()}"`;

/** Alt+H: dashboard; "leave / data will be lost?" -> Yes. */
export async function home(app: App): Promise<void> {
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // live 18-Dec-2026 (TC_CPUR_041 clean-up, fail_step_268): after deleting a bill from the list, Alt+H raised
  // "Transaction data will be loss, Are you sure you want to close?" whose Yes the optional #btnYes click above missed,
  // so the dashboard never came. outstandingSteps.home answers that confirmation / closes open windows, then waits Net Sale.
  await osHome(app);
  await app.sleep(2);
}

/** Side menu Purchase > <entry> (list page). */
export async function purchaseMenu(app: App, entry: string): Promise<void> {
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  await app.click(`xpath=//a[starts-with(@id,"menu-3-") and @title="${entry}"]`, { note: `Purchase > ${entry}` });
  await app.sleep(3);
}

/** Purchase > Bill: the 'Purchase Bill List'. */
export async function purchaseBillList(app: App): Promise<void> {
  await purchaseMenu(app, 'Bill');
  await app.waitText('Purchase Bill List');
  await app.sleep(2);
}

/** "Open Purchase > Bill and press Create/F2 (the 'Select Party' window opens by itself)". */
export async function newPurchaseBill(app: App): Promise<void> {
  await purchaseBillList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(3);
  // Some companies wait on Entry Date first: Enter keeps today's date and opens the party list
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: keep today' });
  await app.waitText('Select Party');
  await app.sleep(2);
}

/** "In the party window search <name> and click it"; "If the 'Start Manual Entry' popup shows, click Start Manual Entry". */
export async function pickParty(app: App, name: string): Promise<void> {
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][${sameText(name)}])[1]`, { insideModal: true, note: `Party ${name}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
}

/**
 * Party of the case, or - when that ledger is not in the company - an existing QA ledger of the same kind
 * (owner's rule 11-Dec-2026: missing data -> use existing data, the test case itself stays as it is).
 * Returns the name that was picked; the step log says when the fallback was used.
 */
export async function pickPartyOr(app: App, name: string, fallback: string): Promise<string> {
  if (app.pendingFailure) return name;
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  const there = await app.page.locator(`xpath=//ngb-modal-window//div[@col-id][${sameText(name)}]`).count().catch(() => 0);
  if (there) {
    await pickParty(app, name);
    return name;
  }
  await app.note(`TEST DATA: ledger ${name} is not in this company; using the existing ledger ${fallback} instead`);
  await pickParty(app, fallback);
  return fallback;
}

/** A pending Challan / Order / Quotation window of the party is closed: this is a direct entry. */
export async function closePendingWindow(app: App): Promise<void> {
  for (const title of ['Pending Orders of', 'Pending Challans of', 'Pending Purchase Orders', 'Pending Challans', 'Pending Quotation']) {
    await app.press('Escape', { optional: true, ifText: title, note: `Close the '${title}' window (direct entry)` });
  }
  await app.sleep(1);
}

/** Entry Date stays today; Invoice No. = `inv` (Enter); Invoice Date = today (Enter); pending window closed. */
export async function billHeader(app: App, inv: string): Promise<void> {
  await app.assertValue('input[id^="txtbillDate"]', '{today}', { note: 'Entry Date is today' });
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice Date: today' });
  await app.sleep(2);
  await closePendingWindow(app);
  await app.press('Enter', { target: 'input[id^="txtStore"]', optional: true, note: 'Store: keep the default (when asked)' });
  await app.sleep(1);
}

/** Grid row 1: Product = `item`, Enter. */
export async function pickItem(app: App, item: string): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
}

/** Batch cell of row 1: type a new batch name, Enter. */
export async function newBatch(app: App, batch: string): Promise<void> {
  await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
  await app.fill('#txt-batchLinkID-0', batch, { insideModal: true, note: `New batch ${batch}` });
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(2);
}

/** Expiry cell: month and year typed as digits (MMYY), then `leaveKey`. */
export async function expiry(app: App, mmyy: string, leaveKey: 'Tab' | 'Enter'): Promise<void> {
  for (const k of mmyy) await app.press(k, { note: `Expiry ${mmyy.slice(0, 2)}/20${mmyy.slice(2)}` });
  await app.press(leaveKey);
  await app.sleep(1.5);
}

/** One number cell of row 1 (quantity / free / salePurchaseRate): select all, type, Enter. */
export async function cell(app: App, col: 'quantity' | 'free' | 'salePurchaseRate', value: string | number): Promise<void> {
  // the 'no Qty cell' case (two-unit item: Unit-2 / Unit-1 columns) is handled in cellAt
  if (col === 'quantity') return cellAt(app, 0, col, value);
  await app.press('Control+a', { target: `#txt-${col}-0` });
  await app.fill(`#txt-${col}-0`, value, { insideModal: true, note: `${col} = ${value}` });
  await app.press('Enter', { target: `#txt-${col}-0` });
  await app.sleep(1.5);
}

/**
 * "Click 'F10 / End Save': focus walks Bill Discount, then Bill Value; click it again on Bill Value; click Save in
 * the save window". Seen live 11-Dec-2026 (QA Pharma Distribution): two clicks only reach Bill Value, the third
 * saves. After a save a new bill opens with its 'Select Party' list, so the button is clicked until that list (or a
 * save window) is there, at most 4 times.
 */
/** 'GST Summary' window (shown at save for a registered supplier, live 15-Dec-2026): its own Save. */
export const GST_SUMMARY_SAVE = 'xpath=//ngb-modal-window[contains(.,"GST Summary")]//button[contains(normalize-space(),"Save")]';
export async function gstSummarySave(app: App): Promise<void> {
  await app.click(GST_SUMMARY_SAVE, { optional: true, insideModal: true, ifText: 'GST Summary', note: 'GST Summary: Save (when shown)' });
}

/** Cursor on the Bill Value box (after F10 walks Bill Discount -> Bill Value, or after GST Summary Save): Enter there
 *  goes on with the save (live 15-Dec-2026: the Save button and the F10 key did nothing on that box). */
export async function enterOnBillValue(app: App): Promise<void> {
  const on = await app.page.evaluate(() => /billValue/i.test((document.activeElement as HTMLElement | null)?.id || '')).catch(() => false);
  if (on && !(await app.page.locator('ngb-modal-window').count())) await app.press('Enter', { note: 'Enter on Bill Value (goes on with the save)' });
}

export async function savePurchaseBill(app: App): Promise<void> {
  await app.click('button[id^="btnSave"] >> visible=true', { note: 'F10 / End Save' });
  await app.sleep(2.5);
  for (let i = 0; i < 3; i++) {
    await gstSummarySave(app);
    await enterOnBillValue(app);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true, unlessText: 'Select Party', note: 'New Ref: Proceed (when asked)' });
    await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true, unlessText: 'Select Party', note: 'Bill Adjustment: Save (when shown)' });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save" or normalize-space()="SAVE"]', { optional: true, insideModal: true, unlessText: 'Select Party', note: 'Save window: Save (when shown)' });
    await app.click('button[id^="btnSave"] >> visible=true', { optional: true, unlessText: 'Select Party', note: 'F10 / End Save again (Bill Discount -> Bill Value -> save)' });
    await app.sleep(2.5);
  }
}

/** Leave an open bill without saving and go to the dashboard (clean-up). */
export async function leaveBill(app: App): Promise<void> {
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await home(app);
}

/** Item list (Alt+I): the stock of `item` is stored as ctx.<saveAs>. */
export async function readItemStock(app: App, item: string, saveAs: string): Promise<void> {
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', item);
  await app.sleep(2.5);
  await app.readValue(`xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="${item}"]]//div[@col-id="Opening"]`, saveAs, { note: `Stock of ${item}` });
}

/** Item list (Alt+I): the stock of `item` is ctx.<base> + delta. */
export async function assertItemStock(app: App, item: string, base: string, delta: number): Promise<void> {
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', item);
  await app.sleep(2.5);
  const want = delta === 0 ? `{ctx.${base}}` : `{ctx.${base}${delta > 0 ? '+' : '-'}${Math.abs(delta)}}`;
  await app.assertVisible(`xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="${item}"]]//div[@col-id="Opening" and normalize-space(.)="${want}"]`, { note: `Stock of ${item} changed by ${delta}` });
}

/** XPath of the list row that has a cell with exactly the number `no` (Invoice No. / Bill No.; `col` narrows it to one column). */
// rerun 15-Dec-2026: the Invoice No. box keeps 16 characters, so 'QA-CPUR-061-15174914' is saved as 'QA-CPUR-061-1517':
// a row matches when its cell is the number itself or its first 16 characters (at least 12 long)
export const listRow = (no: string, col = '') => `(//div[@role="row"][.//div[@col-id${col ? `="${col}"` : ''}][normalize-space(.)="${no}" or (string-length(normalize-space(.)) >= 12 and normalize-space(.)=substring("${no}", 1, 16))]])[1]`;

/** In an open purchase list: three dots of the row -> Delete -> Yes (every step optional: used for clean-up). */
export async function deleteListRow(app: App, no: string, col = ''): Promise<void> {
  await app.click(`xpath=${listRow(no, col)}//div[@col-id="tmp_LedgerName"]`, { optional: true, note: `Focus row ${no}` });
  await app.sleep(1);
  await app.click(`xpath=${listRow(no, col)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true, note: 'Row menu (three dots)' });
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(4);
}

// ---------------------------------------------------------------------------------------------------------------
// Added 14-Dec-2026 for "Ten Points Test Cases (2).xlsx", sheet "14-12-2026" (TC_CPUR_*). New functions only; the
// ones above are unchanged. Selectors come from the converted specs of the same screens (TC_CPUR_031/054/055/057/061,
// TC_CPUR_014 pencil, TC_PUR_080 Date Filter) and backend/knowledge/purchase.yaml.

/** XPath of the footer 'Invoice Value' showing `v` (e.g. "1,120.00"). */
export const invoiceValue = (v: string) =>
  `xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"${v}")]`;

/** XPath of a footer tax row (CGST / SGST / IGST) showing `v`. */
export const taxValue = (tax: string, v: string) =>
  `xpath=//div[normalize-space()="${tax}"]/following-sibling::div[1][normalize-space(translate(.," "," "))="${v}"]`;

/** One number cell of line `row` (quantity / free / salePurchaseRate / discount1): select all, type, Enter. */
export async function cellAt(app: App, row: number, col: string, value: string | number): Promise<void> {
  // Live 15-Dec-2026 (TC_CPUR_048, QA Billing General): an item with two units shows 'Unit-2' and '<unit>' (PCS)
  // columns instead of Qty, so #txt-quantity-N is not there; the cursor already stands in the PCS cell. Then the
  // quantity goes into the focused cell (its id is logged).
  if (col === 'quantity' && !app.pendingFailure
    && !(await app.page.locator(`#txt-quantity-${row}`).first().waitFor({ state: 'visible', timeout: 2500 }).then(() => true, () => false))) {
    let id = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '');
    // rerun 4, 15-Dec (TC_CPUR_019): the 'Select Item' window was still open with the item found and highlighted
    // (focus on #mrgSearchBox): the first Enter came before the list loaded. Press Enter again to take the item.
    for (let k = 0; k < 2 && /search/i.test(id) && await app.page.locator('ngb-modal-window:has-text("Select Item")').count(); k++) {
      await app.press('Enter', { note: `Line ${row + 1}: Select Item still open: Enter takes the highlighted item` });
      await app.sleep(2);
      id = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '');
    }
    if (col === 'quantity' && await app.page.locator(`#txt-quantity-${row}`).first().isVisible().catch(() => false)) {
      await app.fill(`#txt-quantity-${row}`, String(value), { note: `Line ${row + 1}: Qty ${value}` });
      await app.press('Enter', { target: `#txt-quantity-${row}` });
      return;
    }
    // rerun 15-Dec (QA Chemist): focus was still on #txt-expiryDate-0 and the quantity went into the expiry. Only a
    // unit / quantity cell takes it: otherwise click the line's Unit-1 cell (col-id unitToEnteredValue) first.
    if (!/unit|quantity/i.test(id)) {
      await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="unitToEnteredValue"])[1]`, { note: `Line ${row + 1}: Unit-1 cell (focus was on ${id ? '#' + id : 'nothing'})` });
      await app.sleep(1);
      id = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '');
    }
    await app.note(`Line ${row + 1}: no Qty cell; quantity typed in the focused cell ${id ? '#' + id : '(no id)'}`);
    const tgt = id ? `#${id}` : undefined;
    await app.press('Control+a', tgt ? { target: tgt } : {});
    for (const ch of String(value)) await app.press(ch, tgt ? { target: tgt, note: `Line ${row + 1}: quantity = ${value}` } : { note: `Line ${row + 1}: quantity = ${value}` });
    await app.press('Enter', tgt ? { target: tgt } : {});
    await app.sleep(1.5);
    return;
  }
  await app.press('Control+a', { target: `#txt-${col}-${row}` });
  await app.fill(`#txt-${col}-${row}`, value, { insideModal: true, note: `Line ${row + 1}: ${col} = ${value}` });
  await app.press('Enter', { target: `#txt-${col}-${row}` });
  await app.sleep(1.5);
}

/** Line `row`: Product = `item` from the 'Select Item' list (Enter). */
export async function pickItemAt(app: App, row: number, item: string): Promise<void> {
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: `Open the item list on line ${row + 1} (it may already be open)` });
  await app.waitText('Select Item');
  await app.sleep(1);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="${row}"]//div[contains(.,"${item}")]`, { note: `Line ${row + 1} is ${item}` });
}

/**
 * "Product = <item> (Enter), Qty (Enter), Free (Enter), Rate (Enter); if the 'Batch Details' window opens for a new
 * batch, type M.R.P. <mrp> and press Enter"; Disc: Enter (next line).
 */
export async function itemLine(app: App, row: number, item: string, qty: number | string, free: number | string, rate: number | string,
  mrp: number | string = 150): Promise<void> {
  await pickItemAt(app, row, item);
  // TODO live: in a batch-wise company the batch cell comes before Qty; the 'Batch Details' window is answered below
  await app.press('Enter', { target: `#txt-batchLinkID-${row}`, optional: true, note: 'Batch: keep / new (only in a batch-wise company)' });
  await cellAt(app, row, 'quantity', qty);
  await cellAt(app, row, 'free', free);
  await cellAt(app, row, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.fill('#txtmrp', mrp, { optional: true, ifText: 'Batch Details', insideModal: true, note: `Batch Details: M.R.P. ${mrp} (only for a new batch)` });
  await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
  await app.sleep(1);
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'Disc: Enter (next line)' });
  await app.sleep(1.5);
}

/**
 * Footer 'Additional Details' row `row` (the first free row is 2 in the converted specs: rows 0/1 are the goods and
 * tax lines of the same grid): Spacebar -> 'Select Expense' -> `ledger` -> Enter -> % -> Amount.
 */
export async function additionalLedger(app: App, row: number, ledger: string, v: { percent?: number | string; amount?: number | string }): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="ledgerLinkID"])[1]`, { note: `Additional Details: row ${row}` });
  await app.sleep(1);
  await app.press('Space', { target: `#txt-ledgerLinkID-${row}`, note: 'Spacebar: expense ledgers' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', ledger, { optional: true, insideModal: true, note: `Search ${ledger}` });
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${ledger}"]`, { insideModal: true, note: ledger });
  await app.press('Enter');
  await app.sleep(1.5);
  if (v.percent !== undefined) {
    await app.press('Control+a', { target: `#txt-percentage-${row}` });
    await app.fill(`#txt-percentage-${row}`, v.percent, { note: `% = ${v.percent}` });
  }
  await app.press('Enter', { target: `#txt-percentage-${row}` });
  await app.sleep(1);
  if (v.amount !== undefined) {
    await app.press('Control+a', { target: `#txt-amount-${row}` });
    await app.fill(`#txt-amount-${row}`, v.amount, { note: `Amount = ${v.amount}` });
    await app.press('Enter', { target: `#txt-amount-${row}` });
    await app.sleep(2);
  }
}

/** XPath of the Purchase Bill List row of supplier invoice no. `inv` (column partyBillNo). */
export const billRow = (inv: string) => `xpath=${listRow(inv, 'partyBillNo')}`;

/**
 * Purchase > Bill list: "Use the Date Filter so the test bill's date is included and click Apply; type the bill's
 * Invoice No. in the search box to find the row". The list shows This Week by default (a bill of today is in it).
 */
export async function findBill(app: App, inv: string): Promise<void> {
  await purchaseBillList(app);
  // TODO live: Date Filter (Alt+D) button text is 'Apply' (sheet) or 'Ok' (GSTR-2 in TC_PUR_080); both are tried
  await app.press('Alt+d', { optional: true, note: 'Date Filter' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Apply" or normalize-space()="Ok" or normalize-space()="OK"]', { optional: true, insideModal: true, ifText: 'Date Filter', note: 'Date Filter: Apply (today is in the range)' });
  await app.sleep(3);
  // live 15-Dec-2026 (TC_CPUR_061): the search box could not be typed in after the Date Filter: a window was still
  // open over the list. Log what is open, close it with Escape, then type in the first visible search box of the page.
  const open = await app.page.evaluate(() => ([...document.querySelectorAll('ngb-modal-window, .modal.show, .dropdown-menu.show, .ngb-dp, bs-daterangepicker-container, .daterangepicker')] as HTMLElement[])
    .filter((e) => e.getClientRects().length).map((e) => `${e.tagName}.${String(e.className).slice(0, 30)}: ${(e.innerText || '').replace(/\s+/g, ' ').slice(0, 120)}`).join(' || '));
  if (open) {
    await app.note(`Purchase Bill List: still open after the Date Filter: ${open}`);
    await app.press('Escape', { optional: true, note: 'Close it' });
    await app.sleep(1.5);
  }
  const boxes = await app.page.evaluate(() => ([...document.querySelectorAll('input')] as HTMLInputElement[])
    .filter((e) => e.getClientRects().length && !e.closest('ngb-modal-window') && /search/i.test(`${e.id} ${e.placeholder} ${e.name}`))
    .map((e) => `#${e.id}[${e.placeholder}]`).join(', '));
  await app.note(`Purchase Bill List search boxes: ${boxes || '(none)'}`);
  // rerun 15-Dec: the list's own box is #SearchBox; '(..)[1]' had picked the hidden #controlRoomSearchField first
  const short = String(render(inv, app.vars)).slice(0, 16);
  await app.fill('#SearchBox >> visible=true', short, { optional: true, note: `Search ${short}` });
  await app.sleep(2.5);
  await app.assertVisible(billRow(inv), { note: `Bill ${inv} is in the list` });
}

/** "Press Enter on the bill": focus the row and Enter (pencil as the fallback); the bill opens for modify. */
export async function openBill(app: App, inv: string): Promise<void> {
  await app.click(`xpath=${listRow(inv, 'partyBillNo')}//div[@col-id="tmp_LedgerName"]`, { note: `Focus row ${inv}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Enter on the bill' });
  await app.sleep(4);
  await app.click(`xpath=${listRow(inv, 'partyBillNo')}//button[contains(@class,"edit")]`, { optional: true, unlessText: 'Invoice Value', note: 'Pencil (when Enter did not open it)' });
  await app.sleep(4);
  await app.assertValue('input[id^="txtentryNo"]', inv, { note: `Bill ${inv} is open` });
  // live 19-Dec-2026 (TC_CHEM_151 / TC_CPUR_014 / TC_CPUR_021): Enter opens the saved bill in VIEW mode (buttons F3 Modify,
  // Print, Delete ...; cells and dates not editable). This step promises "opens for modify": click F3 Modify when shown.
  await app.click('xpath=//button[contains(normalize-space(),"Modify")] >> visible=true', { optional: true, note: 'F3 Modify (the bill opened in view mode)' });
  await app.sleep(2);
}

/** Clean-up: Purchase > Bill list -> row of `inv` -> three dots -> Delete -> Yes (every step optional). */
export async function deleteBill(app: App, inv: string): Promise<void> {
  await leaveBill(app);
  await purchaseBillList(app);
  await deleteListRow(app, inv, 'partyBillNo');
  await home(app);
}

/** Ledger list (Alt+L): the balance of `ledger` is stored as ctx.<saveAs> (selector of TC_CPUR_054). */
export const ledgerBalance = (ledger: string) =>
  `xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="${ledger}"]]/@row-index]]`;

export async function openLedgerList(app: App, search: string): Promise<void> {
  await home(app);
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', search);
  await app.sleep(2.5);
}

// ---------------------------------------------------------------------------------------------------------------
// Added 19-Dec-2026 for "Ashutosh Solanki Test Cases.xlsx", tab "18-12-2026" (TC_PUR_067 / TC_PUR_068). New function
// only; savePurchaseBill above is unchanged.

const BA_SAVE = 'xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]';

/** Text of every open window, last (top-most) first. */
async function openWindowsText(app: App): Promise<string> {
  const ms = app.page.locator('ngb-modal-window:visible');
  const out: string[] = [];
  for (let i = (await ms.count()) - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

/**
 * With the purchase 'Bill Adjustment' window open: its Save, then answer whatever comes until the save toast
 * ("Purchase Bill Saved Successfully!", seen live in TC_PUR_004 19-Dec-2026). Returns the toasts seen.
 *  - "<amount> Amount will be transfered into New Ref. Want to proceed?" -> Proceed. code-kb: newmarg-webangular20
 *    bill.adjustment.new.component.ts saveOutstandingBalance asks it only for referenceType 1 with a pending amount;
 *    otherwise the window closes and the bill saves at once (TC_PUR_067 run 1, 19-Dec-2026: no Proceed, bill saved).
 *  - a 'Mode Of Payment' window -> close its account list ('Select Party' with 'Total No of Ledgers') with Esc, then
 *    SAVE (TC_PUR_041 mopSave, live 19-Dec-2026).
 *  - the 'Bill Adjustment' window still open -> Save again (a click while a grid cell is in edit only ends the edit).
 * The save is proven by the toast only: after a save the next bill's 'Select Party' list opens, and the same list
 * also opens over Mode Of Payment, so 'Select Party' on the screen proves nothing.
 */
export async function saveFromBillAdjustment(app: App, timeoutS = 40): Promise<string> {
  const toasts = watchToasts(app);
  await toasts(); // the toast watcher is armed before the click
  await app.click(BA_SAVE, { insideModal: true, note: 'Bill Adjustment: Save' });
  const end = Date.now() + timeoutS * 1000;
  let acted = Date.now();
  while (Date.now() < end) {
    await app.sleep(0.5);
    const said = await toasts();
    if (/saved successfully/i.test(said)) return said;
    if (Date.now() - acted < 3000) continue; // give the app time to answer the last action
    const open = await openWindowsText(app);
    if (/Want to proceed|transfer+ed into/i.test(open)) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"] >> visible=true', { optional: true, insideModal: true, note: 'New Ref: Proceed' });
    } else if (/Mode Of Payment/i.test(open)) {
      await app.press('Escape', { ifText: 'Total No of Ledgers', note: "Close the 'Select Party' list over Mode Of Payment" });
      await app.sleep(1);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"] >> visible=true', { optional: true, insideModal: true, note: "'Mode Of Payment': SAVE" });
    } else if (/Bill Adjustment/i.test(open)) {
      await app.click(BA_SAVE, { optional: true, insideModal: true, note: 'Bill Adjustment: Save again' });
    }
    acted = Date.now();
  }
  return toasts();
}
