// TC_GRBI_157: Delete a multi unit sale bill restores stock in base units   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) sold 2 of the single-unit QA_Item_GST12, so it never had a
// multi unit row and could not check 36 + 24 = 60.
// Test data the script makes itself: a NEW item QA_MU_BOX12_157_<time> (Unit 1st PCS, Unit-2 BOX, conversion 12 =
// "1 BOX = 12 PCS", M.R.P / Sale Rate 120), stock 60 PCS from one purchase bill (QA_Supplier, invoice QA157-<time>),
// then the sheet's precondition bill: 24 PCS (2 BOX) sold, stock 36 PCS. That bill is the one the case deletes.
// Data notes: company QA Grocery (Multi Unit Required In Sale = Yes is its baseline). 'Multi Unit Required In
// Purchase' = No: the purchase quantity 60 is in the base unit PCS (QUESTION: confirm the single purchase quantity is
// taken in Unit 1st). Stock is read in Master > Item list, column 'Opening' (as TC_CSAL_144 read it live).
// Destructive: buys 60 PCS of the test's own item, saves one sale bill and deletes it (the case itself).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const GROCERY = 'QA Grocery';
const ROW0 = '//div[@row-index="0"]';

/** Real WhatsApp / SMS / e-mail is never sent from a test: such requests are aborted while the test runs. */
const SEND = /whatsapp|sendsms|send-sms|smssend|sendmail|send-mail|sendemail|emailsend/i;
const blockSend = (r: import('@playwright/test').Route) => r.abort();
async function blockMessages(app: App): Promise<void> {
  await app.page.route(SEND, blockSend);
}
async function unblockMessages(app: App): Promise<void> {
  await app.page.unroute(SEND, blockSend).catch(() => undefined);
}

/** Type `text` key by key into the grid editor `sel` (the editors take keys, as TC_SALE_314 did live). */
async function typeIn(app: App, sel: string, text: string | number): Promise<void> {
  await app.press('Control+a', { target: sel });
  for (const ch of String(text)) await app.press(ch, { target: sel });
  await app.sleep(0.5);
}

/** Cells of the grid row `idx` outside any window: by col-id AND by header text (an open editor gives its value). */
async function gridRow(app: App, idx = 0): Promise<Record<string, string>> {
  if (app.failed) return {};
  return app.page.evaluate((i) => {
    const heads: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (!h.closest('ngb-modal-window')) heads[h.getAttribute('col-id') || ''] = ((h as HTMLElement).innerText || '').trim();
    });
    const out: Record<string, string> = {};
    document.querySelectorAll(`[role=row][row-index="${i}"] [col-id]`).forEach((c) => {
      if (c.closest('ngb-modal-window') || c.closest('.ag-header')) return;
      const id = c.getAttribute('col-id') || '';
      const inp = c.querySelector('input') as HTMLInputElement | null;
      const v = ((inp && inp.value) || (c as HTMLElement).innerText || '').trim();
      if (!v || out[id]) return;
      out[id] = v;
      if (heads[id]) out[heads[id]] = v;
    });
    return out;
  }, idx);
}

/**
 * Master > Item > Create (F2 in the Item List): a NEW item. Fields as the passing TC_SALE_314 / TC_GRBI_032 (QA
 * Grocery, live 19/20-Nov-2026): #unit = Unit 1st, #secUnit = Unit-2, #txtunitConversion, HSN, the first tax
 * category, Company QA_Agency (typed Q), M.R.P, Sale Rate; no opening stock. Live meaning of the conversion
 * (TC_SALE_314): 1 Unit-2 = <conversion> Unit 1st, so "1 BOX = 12 PCS" is Unit 1st PCS, Unit-2 BOX, conversion 12.
 * `agency: 'Others'` takes the company as lib/testData.ensureItem does (any trade).
 */
async function createItem(app: App, name: string, o: { unit1: string; unit2?: string; conv?: number; mrp: number; rate: number; agency?: 'QA_Agency' | 'Others' }): Promise<void> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Master > Item list (Alt+I)' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown in this company)' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit');
  await app.fill('#unit', o.unit1, { note: `Unit 1st ${o.unit1}` });
  await app.sleep(1);
  await app.press('Enter');
  if (o.unit2) {
    await app.click('#secUnit');
    await app.fill('#secUnit', o.unit2, { note: `Unit-2 ${o.unit2}` });
    await app.sleep(1);
    await app.press('Enter');
    await app.click('#txtunitConversion');
    await app.press('Control+a');
    await app.fill('#txtunitConversion', String(o.conv), { note: `Conversion ${o.conv} (1 ${o.unit2} = ${o.conv} ${o.unit1})` });
    await app.assertValue('#secUnit', o.unit2);
    await app.assertValue('#txtunitConversion', String(o.conv));
  }
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'First tax category' });
  await app.click('#txtcompName');
  if ((o.agency ?? 'QA_Agency') === 'QA_Agency') {
    await app.press('Q', { note: 'Q opens Select Agency with QA_Agency' });
    await app.waitText('Select Agency');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true, note: 'Company QA_Agency' });
    await app.sleep(1);
    await app.assertValue('#txtcompName', 'QA_Agency');
  } else {
    await app.press('Space');
    await app.waitText('Select Agency');
    await app.sleep(1.5);
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, note: 'Company Others' });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.assertValue('#txtcompName', 'Others');
  }
  await app.fill('#txtmrp', String(o.mrp), { note: `M.R.P ${o.mrp}` });
  await app.fill('#txtratea', String(o.rate), { note: `Sale Rate ${o.rate}` });
  await app.press('F10', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Sale > Bill > Create (Alt+N). QA Grocery opens the bill on Cash Account (TC_CSAL_144, live). Returns its Bill No. */
async function newBill(app: App): Promise<string> {
  await os.home(app);
  await app.press('Alt+N', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Invoice Value');
  await app.sleep(5);
  return app.readValue('input[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. of the new bill' });
}

/** Line 1: Select Item -> `item`, then the grocery M.R.P cell = `mrp` (TC_SALE_314, live). The cursor then waits on
 *  the unit cell that 'First Wait in Unit' names. */
async function pickItem(app: App, item: string, mrp: number): Promise<void> {
  await app.click(`xpath=${ROW0}//div[@col-id="itemLinkID"]`, { note: 'Item cell of line 1' });
  await app.sleep(1);
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { optional: true, insideModal: true, note: 'Take the item if the list is still open' });
  await app.sleep(2.5);
  await app.assertVisible(`xpath=${ROW0}//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'Cursor in the M.R.P cell' });
  await typeIn(app, '#txt-batchLinkID-0', mrp);
  await app.press('Enter', { target: '#txt-batchLinkID-0', note: `M.R.P ${mrp}` });
  await app.sleep(2);
}

/** Unit-1 quantity cell of line 1 (#txt-unitToEnteredValue-0) = qty, Enter; then Enter on the Rate (kept). */
async function unit1Qty(app: App, qty: number): Promise<void> {
  await app.assertVisible('#txt-unitToEnteredValue-0:focus', { note: 'Cursor on the Unit-1 quantity cell' });
  await typeIn(app, '#txt-unitToEnteredValue-0', qty);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0', note: `Unit-1 quantity ${qty}` });
  await app.sleep(2);
  await app.assertVisible('#txt-salePurchaseRate-0:focus', { note: 'Cursor on the Rate' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: 'Rate as offered' });
  await app.sleep(2);
}

/** Save the open bill (QA Grocery, TC_CSAL_144 live): Customer Name, F10, F10, Mode Of Payment SAVE (cash), print
 *  window Close (nothing printed). Returns the toasts seen. */
async function saveBill(app: App, customer: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.fill('[formcontrolname="PatientName"]', customer, { note: `Customer Name ${customer} (mandatory in QA Grocery)` });
  await app.press('F10', { note: 'F10 Save' });
  await app.sleep(1.5);
  await app.press('F10', { unlessText: 'Mode Of Payment', note: 'F10 again (from the Bill Discount window)' });
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (cash)' });
  await app.waitText('Select Format', { note: 'Saved: the print window opens' });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true, note: 'Close the print window (nothing printed)' });
  await app.sleep(3);
  const said = await toasts();
  await os.home(app);
  return said;
}

/** Esc > Yes: leave the open bill without saving (os.home answers 'close?' with Yes and ends on the dashboard). */
async function closeBill(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await os.home(app);
}

const listRowX = (no: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${no}"]]`;

/** Sale > Bill list (Alt+M, 'GST Invoice List' in QA Grocery). */
async function saleList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+M', { note: 'Sale > Bill list (Alt+M)' });
  await app.waitText('GST Invoice List');
  await app.sleep(3);
}

/** Is bill `no` in the Sale > Bill list? */
async function inSaleList(app: App, no: string): Promise<boolean> {
  await saleList(app);
  if (app.failed) return false;
  return (await app.page.locator(`xpath=${listRowX(no)}`).count()) > 0;
}

/** Sale > Bill list -> the bill's Edit (Modify): the bill is open again. */
async function openForModify(app: App, no: string): Promise<void> {
  await saleList(app);
  await app.click(`xpath=(${listRowX(no)}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit")])[1]`, { note: `Modify bill ${no}` });
  await app.sleep(6);
  await os.okAlerts(app);
  await app.assertValue('input[formcontrolname="entryNo"]', no, { note: `Bill ${no} is open` });
}

/** Sale > Bill list -> row Action -> Delete -> Yes (TC_CSAL_144, live). Returns the toasts seen. */
async function deleteSaleBill(app: App, no: string): Promise<string> {
  await saleList(app);
  const toasts = os.watchToasts(app);
  await app.click(`xpath=${listRowX(no)}//div[@col-id][normalize-space()="${no}"]`, { note: `Focus bill ${no}` });
  await app.sleep(1.5);
  await app.click(`xpath=${listRowX(no)}//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row Action menu' });
  await app.sleep(1);
  await app.click(`xpath=${listRowX(no)}//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]`, { note: 'Delete' });
  await app.waitText('Do you want to delete this');
  await app.assertText(no);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Yes, delete' });
  await app.sleep(3);
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  return toasts();
}

/**
 * Stock for the test's own item: one purchase bill from QA_Supplier (created when missing, lib/testData) of `qty` at
 * M.R.P `mrp` / rate `rate`. Grid and save keys as the passing TC_GRBI_032 (QA Grocery, live 20-Nov-2026): M.R.P cell,
 * Qty, Free, Rate, Disc., the M.R.P Details window, F10, F10, Save, Bill Value Enter, Bill Adjustment Esc.
 * 'Multi Unit Required In Purchase' is No in QA Grocery: the purchase has one quantity cell (#txt-quantity-0).
 */
async function buy(app: App, item: string, qty: number, mrp: number, rate: number, inv: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+P', { note: 'Purchase > Bill > Create (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await td.pickOrCreateSupplier(app, 'QA_Supplier');
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.fill('[formcontrolname="entryNo"]', inv, { note: `Supplier invoice no. ${inv}` });
  await app.press('Enter', { target: '[formcontrolname="entryNo"]' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Invoice Date' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Store -> Product' });
  await app.sleep(1);
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.fill('#txt-itemLinkID-0', item, { note: `Line 1: ${item}` });
  await app.sleep(2.5);
  await app.press('Enter', { target: '#txt-itemLinkID-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell' });
  await typeIn(app, '#txt-batchLinkID-0', mrp);
  await app.press('Enter', { target: '#txt-batchLinkID-0', note: `M.R.P ${mrp}` });
  await app.sleep(1);
  await typeIn(app, '#txt-quantity-0', qty);
  await app.press('Enter', { target: '#txt-quantity-0', note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-free-0', note: 'Free 0' });
  await typeIn(app, '#txt-salePurchaseRate-0', rate);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-discount1-0', note: 'No discount' });
  await app.waitText('M.R.P Details');
  await app.sleep(1);
  await app.press('Enter', { target: '#txtratea', note: 'M.R.P Details: keep the sale rate' });
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//button[starts-with(@id,"btnSave")]', { note: 'Save' });
  await app.sleep(2.5);
  await app.press('Enter', { note: 'Bill Value -> save' });
  await app.waitText('Bill Adjustment', { note: 'Purchase saved: Bill Adjustment window' });
  await app.press('Escape');
  await app.sleep(2);
  await os.home(app);
}

/** Stock of `item` in Master > Item list (the 'Opening' column, as TC_CSAL_144 read it live in QA Grocery). */
async function itemStock(app: App, item: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Master > Item list (Alt+I)' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  const v = await app.readValue(`xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="${item}"]]//div[@col-id="Opening"]`, 'stock', { note: `Stock of ${item}` });
  await os.home(app);
  return v.trim();
}

/** '60.00' -> 60; '5:0' (BOX:PCS with conversion 12) -> 60 PCS. */
const pcs = (s: string, conv = 12): number => (/^\s*\d+\s*:\s*\d+\s*$/.test(s) ? Number(s.split(':')[0]) * conv + Number(s.split(':')[1]) : os.num(s));

test('Delete a multi unit sale bill restores stock in base units',
  { tag: ['@TC_GRBI_157', '@p1', '@sales', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_157', createsData: true });
  const item = os.freshName('QA_MU_BOX12_157');
  let bill = '';
  let deleted = false;
  let said = '';

  await test.step('Preconditions: QA Grocery, Multi Unit = Yes; a saved sale bill selling 24 PCS (2 BOX) of the PCS / BOX 12 item; item stock now 36 PCS', async () => {
    await app.useCompany(GROCERY);
    await blockMessages(app);
    await app.assertSetting('Multi Unit Required In Sale = Yes');
    await createItem(app, item, { unit1: 'PCS', unit2: 'BOX', conv: 12, mrp: 120, rate: 120 });
    await buy(app, item, 60, 120, 100, os.freshName('QA157').slice(0, 16));
    const start = await itemStock(app, item);
    if (!app.failed) expect(pcs(start), 'stock before the bill: 60 PCS bought').toBe(60);
    bill = await newBill(app);
    await pickItem(app, item, 120);
    await unit1Qty(app, 24);
    const row = await gridRow(app, 0);
    await app.note(`Precondition bill line: ${JSON.stringify(row)}`);
    const saved = await saveBill(app, 'QA_C157');
    if (!app.failed) expect(saved, 'the precondition bill is saved').toMatch(/Saved Successfully/i);
    const now = await itemStock(app, item);
    if (!app.failed) expect(pcs(now), 'item stock now 36 PCS (60 - 24)').toBe(36);
  });

  await test.step('1. Open Sale > Bill (bill list)', async () => {
    await saleList(app);
    await app.assertVisible(`xpath=${listRowX(bill)}`, { note: `Bill ${bill} is in the list` });
  });

  await test.step('2-3. Find the bill and click Action > Delete; confirm the delete question with Yes', async () => {
    said = await deleteSaleBill(app, bill);
    deleted = !app.failed;
  });

  await test.step('4. Read the delete success message', async () => {
    await app.note(`Messages after the delete: ${said || '(none)'}`);
    if (app.failed) return;
    expect(said, 'No error about multi unit rows on delete').not.toMatch(/multi\s*unit|error|can.?t delete/i);
    expect(await inSaleList(app, bill), 'The bill is deleted and disappears from the list').toBe(false);
  });

  await test.step("5. Read the item's stock (Master > Item list or Report > Current Stock)", async () => {
    const after = await itemStock(app, item);
    await app.note(`Stock after the delete: ${after}`);
    if (!app.failed) expect(pcs(after), 'Stock returns to 36 + 24 = 60 PCS (5:0)').toBe(36 + 24);
  });

  await app.cleanup(async () => {
    // the case deletes the bill itself; when it stopped before the delete, the bill is deleted here
    if (bill && !deleted) await deleteSaleBill(app, bill);
    await unblockMessages(app);
    await os.home(app);
  });
});
