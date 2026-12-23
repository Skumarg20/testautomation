// TC_GRBI_194: POS with Ask Bill Remark = Yes opens the remark window before the payment window   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW grocery item QA_Item_RMK_194_<time> (unit PCS, M.R.P / Sale Rate 70) and
// one POS bill of it (cash), deleted at the end.
// Data notes: company QA Grocery. 'POS?' = Yes is one-way: the library sets it only in a run allowed to
// (ALLOW_ONE_WAY_SETTINGS), else the test is SKIPPED at that precondition. 'Ask Bill Remarks' (select#ddl4123, CR
// 4123, baseline No) is set Yes and put back. Remark window and the list's Remarks panel as the passing TC_CSAL_152
// (Sale Bill, QA Grocery, live 19-Nov-2026): window 'Bill Remark', box #txtreason, F10 keeps the remark; Sale > Bill
// list, click the bill row: 'Remarks' shows the remark. WhatsApp / SMS / e-mail requests are blocked.
// QUESTION (sheet, UNVERIFIED): whether the POS uses the same remark window as the Sale Bill.
// Destructive: saves one POS bill (deleted at the end); changes Ask Bill Remarks (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ids from '../../lib/invoiceDesignSteps';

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

// ---- POS (Sale > POS). TODO live: the POS screen was never recorded (POS? = No in every QA company; the library
// turns this one-way setting on only in a run allowed to, else the test is SKIPPED at ensureSetting). Its parts are
// taken from careportal:307770 (Mobile, Name, Date, the category-wise item list on the right, cart Qty / Rate /
// Disc. / Action delete icon, Save) and found by their text, never by a guessed id.

/** Sale > POS: the Point of Sale screen. */
async function openPos(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_pos', { note: 'Sale > POS' });
  await app.waitText('POS');
  await app.sleep(3);
}

/** Pick `item` from the item list on the right of the POS screen. */
async function posPick(app: App, item: string): Promise<void> {
  await app.clickText(item, { note: `Pick ${item} from the item list on the right` });
  await app.sleep(2);
}

/** The cart row of `item` (a grid whose headers have Qty): its cells by header text, plus `_text` (the whole row). */
async function posRow(app: App, item: string): Promise<Record<string, string>> {
  if (app.failed) return {};
  return app.page.evaluate((name) => {
    const rows = [...document.querySelectorAll('[role=row], tr')] as HTMLElement[];
    for (const r of rows) {
      if (!(r.innerText || '').includes(name) || r.closest('ngb-modal-window')) continue;
      const root = r.closest('.ag-root-wrapper, .ag-root, table') as HTMLElement | null;
      if (!root) continue;
      const heads = [...root.querySelectorAll('.ag-header-cell, th')] as HTMLElement[];
      if (!heads.some((h) => /^\s*(qty|quantity)\b/i.test(h.innerText || ''))) continue;   // the cart, not the item list
      const out: Record<string, string> = { _text: (r.innerText || '').replace(/\s+/g, ' ').trim() };
      const val = (c: HTMLElement) => (((c.querySelector('input') as HTMLInputElement | null)?.value) || c.innerText || '').trim();
      if (r.getAttribute('row-index') !== null) {
        const idx = r.getAttribute('row-index');
        heads.forEach((h) => {
          const id = h.getAttribute('col-id');
          const c = id ? root.querySelector(`[role=row][row-index="${idx}"] [col-id="${id}"]`) as HTMLElement | null : null;
          if (c) out[(h.innerText || '').trim()] = val(c);
        });
      } else {
        const cells = [...r.querySelectorAll('td')] as HTMLElement[];
        heads.forEach((h, k) => { if (cells[k]) out[(h.innerText || '').trim()] = val(cells[k]); });
      }
      return out;
    }
    return {};
  }, item);
}

/** A cell of a cart row by its header (first header that matches). */
const cellOf = (row: Record<string, string>, re: RegExp): string => {
  const k = Object.keys(row).find((x) => x !== '_text' && re.test(x));
  return k ? row[k] : '';
};

/** Esc > Yes: close POS without saving. */
async function closePos(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
  await app.sleep(1.5);
  await os.home(app);
}

/** The text of the POS screen now (outside windows). */
async function screenText(app: App): Promise<string> {
  if (app.failed) return '';
  return (await app.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
}

/** Newest Bill No. in Sale > Bill list (lib/invoiceDesignSteps.newestBillNo): a saved POS bill is listed there. */
async function lastBill(app: App): Promise<string> {
  if (app.failed) return '';
  const no = await ids.newestBillNo(app).catch(() => '');
  await app.note(`Newest bill in Sale > Bill list: ${no || '(none)'}`);
  await os.home(app);
  return no;
}

/** Amounts printed after a total word on the screen (Total / Net Amount / Payable / Bill Amount / Grand Total). */
const totalsIn = (text: string): number[] => [...text.matchAll(/(?:total|net\s*amount|payable|bill\s*amount|grand)[^\d-]{0,25}(-?\d[\d,]*\.\d{2})/gi)]
  .map((m) => Number(m[1].replace(/,/g, '')));

/** F10 on the POS bill; the Mode Of Payment window (when it comes) is saved with the amount offered (cash). Returns
 *  the toasts seen within ~10 s. */
async function posSave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  await app.sleep(3);
  if (!app.failed && await app.page.getByText('Mode Of Payment').first().isVisible().catch(() => false)) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (cash)' });
  }
  for (let i = 0; i < 10 && !app.failed && !/Saved Successfully|Updated Successfully/i.test(await toasts()); i++) await app.sleep(1);
  const said = await toasts();
  await app.note(`After the POS save: ${said || '(no message)'}`);
  return said;
}

const listRowX = (no: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${no}"]]`;

/** Sale > Bill list -> row Action -> Delete -> Yes (TC_CSAL_144, live in QA Grocery). `mine`: a text the row must
 *  show (the bill value) - "is this my bill?": when it is not there the step fails and nothing is deleted. */
async function deleteSaleBill(app: App, no: string, mine: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+M', { note: 'Sale > Bill list (Alt+M)' });
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  await app.assertVisible(`xpath=${listRowX(no)}[contains(.,"${mine}")]`, { note: `Bill ${no} is the test's own (shows ${mine})` });
  await app.click(`xpath=${listRowX(no)}//div[@col-id][normalize-space()="${no}"]`, { note: `Focus bill ${no}` });
  await app.sleep(1.5);
  await app.click(`xpath=${listRowX(no)}//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row Action menu' });
  await app.sleep(1);
  await app.click(`xpath=${listRowX(no)}//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]`, { note: 'Delete' });
  await app.waitText('Do you want to delete this');
  await app.assertText(no);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Yes, delete' });
  await app.sleep(3);
  await os.home(app);
}

const REMARK = 'QA remark 194';

test('POS with Ask Bill Remark = Yes opens the remark window before the payment window',
  { tag: ['@TC_GRBI_194', '@p3', '@sales', '@pos'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_194', createsData: true });
  const item = os.freshName('QA_Item_RMK_194');
  let before = '';
  let bill = '';
  let toasts: () => Promise<string> = async () => '';

  await test.step('Preconditions: QA Grocery; POS? = Yes; Ask Bill Remark = Yes; a grocery item', async () => {
    await app.useCompany(GROCERY);
    await blockMessages(app);
    await app.ensureSetting('POS? = Yes');
    await app.ensureSetting('Ask Bill Remarks = Yes');
    await createItem(app, item, { unit1: 'PCS', mrp: 70, rate: 70 });
    before = await lastBill(app);
  });

  await test.step('1. Open Sale > POS (the Point of Sale screen opens with Mobile, Name and Date fields and the category-wise item list on the right)', async () => {
    await openPos(app);
  });

  await test.step('2. Pick the item from the item list on the right (or type / scan its name or barcode)', async () => {
    await posPick(app, item);
  });

  await test.step('3. In the cart row keep Qty = 1 and the Rate shown', async () => {
    const row = await posRow(app, item);
    await app.note(`Cart row: ${JSON.stringify(row)}`);
    if (!app.failed) expect(os.num(cellOf(row, /^(qty|quantity)/i)), 'Qty 1').toBe(1);
  });

  await test.step('4. Click Save (or press F10)', async () => {
    toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 Save' });
    await app.waitText('Bill Remark', { note: 'the remark window opens' });
    await app.screenshot('TC_GRBI_194_remark');
    if (!app.failed) {
      expect(await app.page.getByText('Mode Of Payment').first().isVisible().catch(() => false),
        'The remark window opens first, before the Mode of Payment window').toBe(false);
    }
  });

  await test.step("5. In the remark window type 'QA remark 194' and continue (Enter / OK)", async () => {
    await app.fill('#txtreason', REMARK, { insideModal: true, note: `Remark ${REMARK}` });
    await app.press('F10', { target: '#txtreason', note: 'Keep the remark (as TC_CSAL_152)' });
    await app.waitText('Mode Of Payment', { note: 'then the Mode of Payment window' });
  });

  await test.step('6. In the Mode of Payment window put the full amount in Cash and click SAVE', async () => {
    // the window offers the bill amount in Cash (TC_CSAL_144 saved it as offered)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (cash, full amount)' });
    await app.sleep(4);
    const said = await toasts();
    await app.note(`After the save: ${said || '(no message)'}`);
    if (!app.failed) expect(said, 'the bill is saved').toMatch(/Saved Successfully/i);
    await closePos(app);
  });

  await test.step('7. Open Sale > Bill list (Alt+M), open the new bill and read its Remark / Narration', async () => {
    bill = await lastBill(app);
    if (!app.failed) expect(bill, 'a new bill is in the list').not.toBe(before);
    await app.press('Alt+M', { note: 'Sale > Bill list (Alt+M)' });
    await app.waitText('GST Invoice List');
    await app.sleep(3);
    await app.click(`xpath=//div[@role="row"][.//div[@col-id][normalize-space()="${bill}"]]`, { note: `The new bill ${bill}` });
    await app.sleep(2);
    await app.screenshot('TC_GRBI_194_list');
    await app.assertVisible(`xpath=//*[normalize-space(text())="Remarks"]/following::*[normalize-space()="${REMARK}"][1]`, { note: `The saved bill shows the remark '${REMARK}'` });
  });

  await app.cleanup(async () => {
    await closePos(app);
    if (bill && bill !== before) await deleteSaleBill(app, bill, '70.00');
    await app.undoSettings();
    await unblockMessages(app);
    await os.home(app);
  });
});
