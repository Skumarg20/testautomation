// TC_GRBI_151: Multi unit with 3 units: rate-in-unit division rule does not apply   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_MU3_151_<time> with three units PCS / BOX 12 / CARTON 144, sale
// rate (and M.R.P) 600.00. No bill is saved.
// Data notes: company QA Grocery (Multi Unit Required In Sale = Yes is its baseline). Control Room > Multi Unit
// Required In Sale > Configure ('Multi Unit Billing'): No. of unit required = 3 and Rate in unit = Unit2, set by the
// test and put back (sheet step 7; the fixture also puts back whatever the test changed). The bill opens on Cash
// Account (QA Grocery); the sheet's party QA_Party_Debtor is not part of the expected result.
// TODO live: the third-unit fields of Create Item (shown only with No. of unit required = 3) were never seen; they are
// found by their label text ('3rd Unit' / 'Unit-3' and the conversion box after it).
// Destructive: changes two Control Room settings (put back); nothing is saved.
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

/** Create Item with three units (Unit 1st PCS, Unit-2 BOX conversion 12, Unit-3 CARTON conversion 144 PCS). */
async function createThreeUnitItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Master > Item list (Alt+I)' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit');
  await app.fill('#unit', 'PCS', { note: 'Unit 1st PCS' });
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#secUnit');
  await app.fill('#secUnit', 'BOX', { note: 'Unit-2 BOX' });
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  await app.fill('#txtunitConversion', '12', { note: 'Conversion 12 (1 BOX = 12 PCS)' });
  // TODO live: third unit and its conversion, by their labels
  const third = 'xpath=(//*[self::label or self::span or self::div][normalize-space(text())="Unit-3" or normalize-space(text())="Unit 3" or normalize-space(text())="3rd Unit" or normalize-space(text())="Unit 3rd"]/following::input[1])[1]';
  await app.click(third, { note: 'Unit-3' });
  await app.fill(third, 'CARTON', { note: 'Unit-3 CARTON' });
  await app.sleep(1);
  await app.press('Enter');
  const thirdConv = 'xpath=(//*[self::label or self::span or self::div][normalize-space(text())="Unit-3" or normalize-space(text())="Unit 3" or normalize-space(text())="3rd Unit" or normalize-space(text())="Unit 3rd"]/following::input[contains(@id,"onversion") or contains(@formcontrolname,"onversion")][1])[1]';
  await app.fill(thirdConv, '144', { note: 'Unit-3 conversion: 1 CARTON = 144 PCS' });
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'First tax category' });
  await app.click('#txtcompName');
  await app.press('Q', { note: 'Q opens Select Agency with QA_Agency' });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true, note: 'Company QA_Agency' });
  await app.sleep(1);
  await app.fill('#txtmrp', '600', { note: 'M.R.P 600' });
  await app.fill('#txtratea', '600', { note: 'Sale Rate 600.00' });
  await app.press('F10', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

test('Multi unit with 3 units: rate-in-unit division rule does not apply',
  { tag: ['@TC_GRBI_151', '@p3', '@sales', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_151', createsData: true });
  const item = os.freshName('QA_MU3_151');
  let bill = '';

  await test.step('Preconditions: QA Grocery; Multi Unit = Yes; Multi Unit Billing: No. of unit required = 3, Rate in unit = Unit2; three-unit item at 600.00', async () => {
    await app.useCompany(GROCERY);
    await app.assertSetting('Multi Unit Required In Sale = Yes');
    await app.ensureSetting('Multi Unit Required In Sale > No. of unit required = 3');
    await app.ensureSetting('Rate in Unit in Sale? = Unit2');
    await createThreeUnitItem(app, item);
  });

  await test.step('1. Open Sale > Bill and click Create (a new Sale Bill opens)', async () => {
    bill = await newBill(app);
  });

  await test.step('2. Party: pick QA_Party_Debtor and press Enter', async () => {
    // QA Grocery opens the bill on Cash Account: see the data note
    await app.assertVisible(`xpath=${ROW0}//div[@col-id="itemLinkID"]`, { note: 'Item cell of line 1' });
  });

  await test.step('3. Item cell: pick the three-unit item and press Enter', async () => {
    await pickItem(app, item, 600);
  });

  await test.step('4. Quantity: type 1 in the first quantity cell and press Enter', async () => {
    // QUESTION: the sheet marks the labels of the three-unit quantity cells UNVERIFIED; the first one is the Unit-1 cell
    await unit1Qty(app, 1);
  });

  await test.step('5. Read the Rate cell and the line Amount', async () => {
    const row = await gridRow(app, 0);
    await app.note(`Line 1: ${JSON.stringify(row)}`);
    await app.screenshot('TC_GRBI_151_line');
    if (app.failed) return;
    expect(os.num(row.salePurchaseRate ?? row.Rate), 'Rate stays 600.00 (not divided by the conversion: not 50.00)').toBe(600);
    expect(os.num(row.DisplayAmount ?? row.Amount), 'Amount = 1 x 600.00 = 600.00').toBe(600);
  });

  await test.step('6. Press Esc and answer Yes to close without saving', async () => {
    await closeBill(app);
    if (!app.failed) expect(await inSaleList(app, bill), 'Nothing is saved: the bill number is not in the Sale > Bill list').toBe(false);
  });

  await app.cleanup(async () => {
    await test.step('7. Control Room: put No. of unit required back to its old value', async () => {
      await os.home(app);
      await app.undoSettings();   // No. of unit required and Rate in unit back to what they were
      await os.home(app);
    });
  });
});
