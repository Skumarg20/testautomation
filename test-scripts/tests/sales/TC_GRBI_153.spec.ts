// TC_GRBI_153: Unit-wise rates: Rate in Unit = Unit1 / Unit2 picks the matching unit row's sale rate   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_MU_BOX12_153_<time> (Unit 1st PCS, Unit-2 BOX, conversion 12 =
// "1 BOX = 12 PCS") with unit rows PCS sale rate 50.00 and BOX sale rate 550.00. No POS bill is saved.
// Data notes: company QA Grocery (Multi Unit Required In Sale = Yes is its baseline). 'POS?' = Yes is one-way: the
// library sets it only in a run allowed to (ALLOW_ONE_WAY_SETTINGS), else the test is SKIPPED at that precondition.
// 'Set Unitwise Sales/Purchase rate?' = Yes and 'Rate in Unit in Sale?' = Unit1 then Unit2 are set by the test and put
// back (sheet step 8).
// QUESTION (sheet, UNVERIFIED): which unit row is MultiUnits[0], so which of 550.00 / 50.00 Unit1 gives. The script
// records both and asserts what the sheet fixes: one run 550.00, the other 50.00, never equal.
// TODO live: the item master's unit rows and the POS screen were never seen (see the POS note below).
// Destructive: changes Control Room settings (put back); no bill is saved.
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

/** TODO live: Modify Item -> the unit rows (one per unit) -> Sale Rate of `unit` = `rate` -> Save. */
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

test("Unit-wise rates: Rate in Unit = Unit1 / Unit2 picks the matching unit row's sale rate",
  { tag: ['@TC_GRBI_153', '@p2', '@sales', '@pos', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_153', createsData: true });
  const item = os.freshName('QA_MU_BOX12_153');
  const rates: Record<string, number> = {};
  let before = '';

  await test.step('Preconditions: QA Grocery; POS? = Yes; Multi Unit = Yes, Unit wise rate = Yes; PCS / BOX 12 item, PCS 50.00, BOX 550.00', async () => {
    await app.useCompany(GROCERY);
    await app.ensureSetting('POS? = Yes');
    await app.assertSetting('Multi Unit Required In Sale = Yes');
    await app.ensureSetting('Set Unitwise Sales/Purchase rate? = Yes');
    await createItem(app, item, { unit1: 'PCS', unit2: 'BOX', conv: 12, mrp: 550, rate: 550 });
    await unitWiseRates(app, item, [['PCS', 50], ['BOX', 550]]);
  });

  await test.step('1. Set Rate in unit = Unit1 (0) in Control Room > Multi Unit > Configure, Save, refresh', async () => {
    await app.setSetting('Rate in Unit in Sale? = Unit1');
    await app.reload();
  });

  await test.step('2. Open Sale > POS', async () => {
    before = await lastBill(app);
    await openPos(app);
  });

  await test.step('3. Scan / search the PCS / BOX item and add it', async () => {
    await posPick(app, item);
  });

  await test.step('4. Read the Rate of the row and note it', async () => {
    const row = await posRow(app, item);
    await app.note(`Rate in unit Unit1: cart row ${JSON.stringify(row)}`);
    await app.screenshot('TC_GRBI_153_unit1');
    rates.Unit1 = os.num(cellOf(row, /^rate/i));
    if (!app.failed) expect(row._text, 'the item is in the cart').toBeTruthy();
  });

  await test.step('5. Remove the row (Action delete icon) and press Esc > Yes to close POS', async () => {
    await app.click(`xpath=(//*[@role="row" or self::tr][contains(.,"${item}")][.//input or .//*[contains(@class,"trash") or contains(@class,"delete") or contains(@title,"Delete")]]//*[contains(@class,"trash") or contains(@class,"delete") or contains(@title,"Delete")])[1]`, { note: 'Action delete icon of the row' });
    await app.sleep(2);
    await closePos(app);
  });

  await test.step('6. Set Rate in unit = Unit2 (1), Save, refresh', async () => {
    await app.setSetting('Rate in Unit in Sale? = Unit2');
    await app.reload();
  });

  await test.step('7. Open Sale > POS, add the same item, read the Rate', async () => {
    await openPos(app);
    await posPick(app, item);
    const row = await posRow(app, item);
    await app.note(`Rate in unit Unit2: cart row ${JSON.stringify(row)}`);
    await app.screenshot('TC_GRBI_153_unit2');
    rates.Unit2 = os.num(cellOf(row, /^rate/i));
    await app.note(`Rates recorded: Unit1 -> ${rates.Unit1}, Unit2 -> ${rates.Unit2}`);
    if (app.failed) return;
    expect([rates.Unit1, rates.Unit2].sort((a, b) => a - b), 'the two runs give the unit rows\' rates: one 50.00 and one 550.00').toEqual([50, 550]);
    expect(rates.Unit1, 'Unit1 and Unit2 must not give the same rate').not.toBe(rates.Unit2);
  });

  await app.cleanup(async () => {
    await test.step('8. Close POS without saving; put Rate in unit back', async () => {
      await closePos(app);
      if (!app.failed) expect(await lastBill(app), 'No POS bill is saved (the newest bill is the one from before)').toBe(before);
      await app.undoSettings();
      await os.home(app);
    });
  });
});
