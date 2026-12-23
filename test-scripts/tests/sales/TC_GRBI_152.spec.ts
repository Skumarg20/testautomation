// TC_GRBI_152: Rate in Unit = UnitWise / Ask shows a rate-unit chooser cell   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_MU_BOX12_152_<time> (Unit 1st PCS, Unit-2 BOX, conversion 12 =
// "1 BOX = 12 PCS") with unit-wise sale rates PCS 50.00 and BOX 550.00. No bill is saved.
// Data notes: company QA Grocery (Multi Unit Required In Sale = Yes is its baseline). 'Set Unitwise Sales/Purchase
// rate?' = Yes and 'Rate in Unit in Sale?' = Ask, then UnitWise, set by the test and put back (sheet step 10).
// The bill opens on Cash Account (QA Grocery); the sheet's party QA_Party_Debtor is not part of the expected result.
// QUESTION: the QA Grocery Control Room baseline (backend/config/qa_baseline/qa_grocery.json, select#ddl608) offers
// only Unit1 / Unit2 for 'Rate in Unit in Sale?'; the sheet's Ask / UnitWise may appear only with unit-wise rates on.
// If they are not offered, step 1 fails (the feature is not there) - it is not skipped.
// TODO live: the item master's unit-wise rate rows and the bill row's rate-unit chooser were never seen; they are
// found by their unit names / an element in line 1 whose id names the rate unit.
// Destructive: changes Control Room settings (put back); nothing is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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

/** TODO live: Modify Item -> the unit-wise rate rows (one per unit) -> Sale Rate of `unit` = `rate` -> Save. */
async function unitWiseRates(app: App, item: string, rates: [string, number][]): Promise<void> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Master > Item list (Alt+I)' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
  await app.click(row);
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Modify ${item}` });
  await app.waitText('Modify Item');
  await app.sleep(3);
  for (const [unit, rate] of rates) {
    const cell = `xpath=(//div[@role="row"][.//div[@col-id][normalize-space()="${unit}"]]//div[contains(translate(@col-id,"SALERT","salert"),"salerate")])[1]`;
    await app.dblclick(cell, { note: `Unit row ${unit}: Sale Rate` });
    await app.sleep(1);
    await app.press('Control+a');
    for (const ch of String(rate)) await app.press(ch);
    await app.press('Enter', { note: `Sale Rate of ${unit} = ${rate}` });
    await app.sleep(1);
  }
  await app.press('F10', { note: 'Save the item' });
  await app.sleep(3);
  await os.home(app);
}

/** The rate-unit chooser of line 1 (TODO live: a select, or an input whose id names the rate unit). */
const CHOOSER = `xpath=(${ROW0}//select | ${ROW0}//input[contains(translate(@id,"RATEUNI","rateuni"),"rateunit") or contains(translate(@id,"RATEUNI","rateuni"),"rateinunit")])[1]`;

test('Rate in Unit = UnitWise / Ask shows a rate-unit chooser cell',
  { tag: ['@TC_GRBI_152', '@p2', '@sales', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_152', createsData: true });
  const item = os.freshName('QA_MU_BOX12_152');
  const qty = 2;

  await test.step('Preconditions: QA Grocery, Multi Unit = Yes, No. of unit required = 2, Unit wise rate = Yes; PCS / BOX 12 item with unit-wise sale rates PCS 50.00, BOX 550.00', async () => {
    await app.useCompany(GROCERY);
    await app.assertSetting('Multi Unit Required In Sale = Yes');
    await app.ensureSetting('Set Unitwise Sales/Purchase rate? = Yes');
    await createItem(app, item, { unit1: 'PCS', unit2: 'BOX', conv: 12, mrp: 550, rate: 550 });
    await unitWiseRates(app, item, [['PCS', 50], ['BOX', 550]]);
  });

  /** Steps 2-8 of the sheet, for one Rate in unit value. */
  const run = async (mode: string, prefix: string) => {
    let bill = '';
    await test.step(`${prefix}2. Open Sale > Bill > Create; Party QA_Party_Debtor, Enter`, async () => {
      bill = await newBill(app);
    });
    await test.step(`${prefix}3. Item cell: pick the PCS / BOX item, Enter`, async () => {
      await pickItem(app, item, 550);
    });
    await test.step(`${prefix}4. Enter a quantity (e.g. 2) and press Enter`, async () => {
      await app.assertVisible('#txt-unitToEnteredValue-0:focus', { note: 'Cursor on the quantity cell' });
      await typeIn(app, '#txt-unitToEnteredValue-0', qty);
      await app.press('Enter', { target: '#txt-unitToEnteredValue-0', note: `Quantity ${qty}` });
      await app.sleep(2);
    });
    await test.step(`${prefix}5. Look at the row: a rate-unit chooser (PCS / BOX) appears`, async () => {
      await app.screenshot(`TC_GRBI_152_${mode}_row`);
      await app.assertVisible(CHOOSER, { note: `${mode}: a chooser cell for the rate unit is shown in the row` });
    });
    await test.step(`${prefix}6. Choose BOX and read the Rate`, async () => {
      await app.select(CHOOSER, 'BOX', { note: 'Rate unit BOX' });
      await app.sleep(2);
      const row = await gridRow(app, 0);
      await app.note(`${mode}, BOX: ${JSON.stringify(row)}`);
      if (app.failed) return;
      expect(os.num(row.salePurchaseRate ?? row.Rate), `${mode}: choosing BOX fills Rate 550.00`).toBe(550);
      expect(os.num(row.DisplayAmount ?? row.Amount), `${mode}: Amount = ${qty} x 550.00`).toBe(qty * 550);
    });
    await test.step(`${prefix}7. Change the chooser to PCS and read the Rate`, async () => {
      await app.select(CHOOSER, 'PCS', { note: 'Rate unit PCS' });
      await app.sleep(2);
      const row = await gridRow(app, 0);
      await app.note(`${mode}, PCS: ${JSON.stringify(row)}`);
      if (app.failed) return;
      expect(os.num(row.salePurchaseRate ?? row.Rate), `${mode}: choosing PCS fills Rate 50.00`).toBe(50);
      expect(os.num(row.DisplayAmount ?? row.Amount), `${mode}: Amount = ${qty} x 50.00`).toBe(qty * 50);
    });
    await test.step(`${prefix}8. Esc > Yes to close without saving`, async () => {
      await closeBill(app);
      if (!app.failed) expect(await inSaleList(app, bill), 'Nothing is saved: the bill is not in the Sale > Bill list').toBe(false);
    });
  };

  await test.step('1. Set Control Room > Multi Unit > Configure > Rate in unit = Ask, Save, refresh', async () => {
    await app.setSetting('Rate in Unit in Sale? = Ask');
    await app.reload();
  });
  await run('Ask', '');

  await test.step('9. Set Rate in unit = UnitWise, Save, refresh and repeat steps 2-8', async () => {
    await app.setSetting('Rate in Unit in Sale? = UnitWise');
    await app.reload();
  });
  await run('UnitWise', '9/');   // same chooser behaviour with UnitWise

  await app.cleanup(async () => {
    await test.step('10. Put Rate in unit back to its old value', async () => {
      await os.home(app);
      await app.undoSettings();
      await os.home(app);
    });
  });
});
