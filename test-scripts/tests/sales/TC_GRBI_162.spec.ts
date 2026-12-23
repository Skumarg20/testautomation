// TC_GRBI_162: 'Enter conversion factor at billing' = Yes allows editing the conversion in the bill row   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet; the old AI script (never run) made the item Unit 1st BOX / Unit-2 PCS (the
// reverse of the sheet) and checked only a '20' anywhere on the screen.
// Test data the script makes itself: a NEW item QA_MU_BOX12_162_<time> (Unit 1st PCS, Unit-2 BOX, conversion 12 =
// "1 BOX = 12 PCS", M.R.P / Sale Rate 120). Bills are closed without saving.
// Data notes: company QA Grocery (Multi Unit Required In Sale = Yes is its baseline; 'Enter conversion factor at
// billing' (CR 2327) = Yes is its baseline). Unit cells as the live-verified TC_SALE_314: Unit-2 (BOX)
// #txt-unitFromEnteredValue-0, Unit-1 (PCS) #txt-unitToEnteredValue-0. The bill opens on Cash Account.
// TODO live / QUESTION (sheet, UNVERIFIED): the name of the row's conversion cell (found by a col-id containing
// 'onversion') and of the row quantity in base units (a col-id / header with 'quantity' or 'Qty' other than the two
// unit cells); careportal:303144 describes 2327 as allowing a decimal Unit-1 instead of an editable conversion.
// Destructive: sets 2327 = No for step 8 and puts it back; nothing is saved.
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

const CONV_CELL = `xpath=(${ROW0}//div[contains(translate(@col-id,"CONVERSION","conversion"),"conversion")])[1]`;

/** Row quantity in base units: a quantity cell of the row that is not one of the two unit cells. */
const rowQty = (row: Record<string, string>): string => {
  const k = Object.keys(row).find((x) => /quantity|^qty/i.test(x) && !/unit(From|To)EnteredValue/i.test(x));
  return k ? row[k] : '';
};

test("'Enter conversion factor at billing' = Yes allows editing the conversion in the bill row",
  { tag: ['@TC_GRBI_162', '@p2', '@sales', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_162', createsData: true });
  const item = os.freshName('QA_MU_BOX12_162');
  let bill = '';

  await test.step("Preconditions: QA Grocery, Multi Unit = Yes; 'Enter conversion factor at billing' (CR 2327) = Yes; PCS / BOX 12 item", async () => {
    await app.useCompany(GROCERY);
    await app.assertSetting('Multi Unit Required In Sale = Yes');
    await app.ensureSetting('Enter conversion factor at billing = Yes');
    await createItem(app, item, { unit1: 'PCS', unit2: 'BOX', conv: 12, mrp: 120, rate: 120 });
  });

  await test.step('1. Open Sale > Bill > Create; Party QA_Party_Debtor, Enter', async () => {
    bill = await newBill(app);   // QA Grocery opens on Cash Account
  });

  await test.step('2. Item cell: pick the PCS / BOX 12 item, Enter', async () => {
    await pickItem(app, item, 120);
  });

  await test.step('3. Move to the conversion cell of the row and change 12 to 10, Enter', async () => {
    await app.dblclick(CONV_CELL, { note: 'Conversion cell of line 1' });
    await app.sleep(1);
    await app.assertVisible(`${CONV_CELL}//input`, { note: 'the conversion cell opens for editing' });
    await app.press('Control+a', { target: `${CONV_CELL}//input` });
    await app.press('1', { target: `${CONV_CELL}//input` });
    await app.press('0', { target: `${CONV_CELL}//input` });
    await app.press('Enter', { target: `${CONV_CELL}//input`, note: 'Conversion 10' });
    await app.sleep(2);
  });

  await test.step('4. Box cell: 2, Enter; piece cell: 0, Enter', async () => {
    await app.click(`xpath=(${ROW0}//div[@col-id="unitFromEnteredValue"])[1]`, { note: 'Box (Unit-2) cell' });
    await app.sleep(1);
    await typeIn(app, '#txt-unitFromEnteredValue-0', 2);
    await app.press('Enter', { target: '#txt-unitFromEnteredValue-0', note: 'BOX 2' });
    await app.sleep(2);
    await typeIn(app, '#txt-unitToEnteredValue-0', 0);
    await app.press('Enter', { target: '#txt-unitToEnteredValue-0', note: 'PCS 0' });
    await app.sleep(2);
  });

  await test.step('5. Read the row quantity', async () => {
    const row = await gridRow(app, 0);
    await app.note(`Line 1: ${JSON.stringify(row)}`);
    await app.screenshot('TC_GRBI_162_row');
    if (app.failed) return;
    expect(os.num(row[Object.keys(row).find((k) => /onversion/i.test(k)) ?? ''] ?? ''), 'the row conversion is now 10').toBe(10);
    expect(os.num(rowQty(row)), 'Row quantity = 2 x 10 = 20 PCS').toBe(20);
  });

  await test.step('6. Esc > Yes to close without saving', async () => {
    await closeBill(app);
    if (!app.failed) expect(await inSaleList(app, bill), 'Nothing is saved: the bill is not in the Sale > Bill list').toBe(false);
  });

  await test.step('7. Open Master > Item, open the item and read Conversion, Esc', async () => {
    await os.home(app);
    await app.press('Alt+I', { note: 'Master > Item list (Alt+I)' });
    await app.waitText('Total no of items');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
    await app.sleep(3);
    const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
    await app.click(row);
    await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Open ${item}` });
    await app.waitText('Modify Item');
    await app.sleep(3);
    await app.assertValue('#txtunitConversion', '12', { note: 'Item master Conversion stays 12' });
    await app.press('Escape');
    await os.home(app);
  });

  await test.step('8. Set CR 2327 = No, repeat steps 1-3 and see whether the conversion cell can be edited; put 2327 back', async () => {
    await app.setSetting('Enter conversion factor at billing = No');
    await app.reload();
    const bill2 = await newBill(app);
    await pickItem(app, item, 120);
    await app.dblclick(CONV_CELL, { note: 'Try the conversion cell of line 1 (the cell is still shown)' });
    await app.sleep(1.5);
    await app.screenshot('TC_GRBI_162_2327_No');
    if (!app.failed) {
      const editor = app.page.locator(`${CONV_CELL}//input`);
      const editable = (await editor.count()) > 0 && (await editor.first().isEditable().catch(() => false));
      expect(editable, 'With 2327 = No the conversion is not editable in the bill row').toBe(false);
    }
    await closeBill(app);
    if (!app.failed) expect(await inSaleList(app, bill2), 'Nothing is saved').toBe(false);
  });

  await app.cleanup(async () => {
    await os.home(app);
    await app.undoSettings();   // 2327 back to what it was (Yes)
    await os.home(app);
  });
});
