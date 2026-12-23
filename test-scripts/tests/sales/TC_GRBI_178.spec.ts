// TC_GRBI_178: POS Billing Unit can be edited only when Multi Unit Required In Sale = Yes   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_MU_BOX12_178_<time> (Unit 1st PCS, Unit-2 BOX, conversion 12 =
// "1 BOX = 12 PCS", M.R.P / Sale Rate 120) in QA Grocery. No POS bill is saved.
// Data notes: 'Multi Unit Required In Sale' (2303) and 'POS?' are one-way settings (the library refuses to change them
// unless the run allows it, else the test is SKIPPED at that precondition). So the "2303 = No" half runs in
// QA Billing General (its baseline: Multi Unit = No) and the "2303 = Yes" half in QA Grocery (its baseline: Yes) -
// the sheet says the Billing cases behave the same - instead of switching 2303 from No to Yes in one company.
// Billing Unit (CR 4366) is the POS? Configure window's row; in the Control Room baseline it is 'Multi unit in POS'
// (select#ddl4366, Unit1 / Unit2; QA Grocery baseline Unit2), set by the test and put back.
// TODO live: the POS? Configure window and the POS cart were never seen; found by text / select id.
// Destructive: POS? on in both companies (one-way, see above); Billing Unit put back; nothing saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ids from '../../lib/invoiceDesignSteps';
import * as crUi from '../../lib/crUi';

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

const POS_CONFIGURE = 'xpath=(//div[contains(@class,"row")][./div[normalize-space()="POS?"]]//button[normalize-space()="Configure"])[1]';
const BILLING_UNIT = 'ngb-modal-window select#ddl4366';

/** Control Room > search POS > Configure on the POS? row: the configuration window is open. */
async function openPosConfigure(app: App): Promise<void> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'POS');
  await app.click(POS_CONFIGURE, { note: 'Configure on the POS? row' });
  await app.sleep(2);
}

test('POS Billing Unit can be edited only when Multi Unit Required In Sale = Yes',
  { tag: ['@TC_GRBI_178', '@p2', '@sales', '@pos', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_178', createsData: true });
  const item = os.freshName('QA_MU_BOX12_178');
  let before = '';

  await test.step('Preconditions: POS? = Yes; Multi Unit Required In Sale (2303) = No (QA Billing General)', async () => {
    await app.useCompany('QA Billing General');
    await app.assertSetting('Multi Unit Required In Sale = No');
    await app.ensureSetting('POS? = Yes');
  });

  await test.step('1. Control Room > Configure > POS? > Configure', async () => {
    await openPosConfigure(app);
    await app.screenshot('TC_GRBI_178_2303_No');
  });

  await test.step('2. Try to change Billing Unit to Unit-1 / Unit-2 and read the note', async () => {
    const win = app.failed ? '' : (await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')).replace(/\s+/g, ' ');
    await app.note(`POS? configuration window (2303 = No): ${win.slice(0, 800)}`);
    if (app.failed) return;
    const box = app.page.locator(BILLING_UNIT).first();
    const editable = (await box.count()) > 0 && (await box.isEnabled().catch(() => false));
    expect(editable, '2303 = No: Billing Unit not editable').toBe(false);
    expect(win, "note 'Enable multi unit in Sale to edit billing unit'").toMatch(/Enable multi unit in Sale to edit billing unit/i);
  });

  await test.step("3. Esc; set 'Multi Unit' = Yes (No. of unit required 2), Save", async () => {
    await app.press('Escape', { note: 'Close the configuration window' });
    await app.sleep(1);
    await app.press('Escape', { note: 'Leave the Control Room' });
    await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "nothing changed: Don't Save (when asked)" });
    await os.home(app);
    await app.undoSettings();   // POS? of QA Billing General back now (the put-back at the end works in the open company only)
    // QA Grocery: Multi Unit = Yes is its baseline (see the data note)
    await app.useCompany(GROCERY);
    await app.assertSetting('Multi Unit Required In Sale = Yes');
    await app.ensureSetting('Multi Unit Required In Sale > No. of unit required = 2');
    await app.ensureSetting('POS? = Yes');
    await createItem(app, item, { unit1: 'PCS', unit2: 'BOX', conv: 12, mrp: 120, rate: 120 });
  });

  await test.step('4. Open POS? > Configure, set Billing Unit = Unit-2, Save, refresh', async () => {
    await openPosConfigure(app);
    if (!app.failed) {
      const box = app.page.locator(BILLING_UNIT).first();
      expect(await box.isEnabled().catch(() => false), '2303 = Yes: Billing Unit can be set').toBe(true);
    }
    await app.press('Escape', { note: 'Close the configuration window' });
    await app.sleep(1);
    await app.press('Escape', { note: 'Leave the Control Room' });
    await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true });
    await os.home(app);
    await app.setSetting('Multi unit in POS = Unit2');   // Billing Unit = Unit-2, saved by the library (put back at the end)
    await app.reload();
    before = await lastBill(app);
  });

  await test.step('5. Open Sale > POS and add the PCS / BOX item', async () => {
    await openPos(app);
    await posPick(app, item);
  });

  await test.step('6. Read the unit in which the row is billed', async () => {
    const row = await posRow(app, item);
    await app.note(`Cart row: ${JSON.stringify(row)}`);
    await app.screenshot('TC_GRBI_178_cart');
    if (!app.failed) expect(row._text, 'the POS row is billed in Unit-2 (BOX)').toMatch(/\bBOX\b/);
  });

  await app.cleanup(async () => {
    await test.step('7. Close POS without saving; put the settings back', async () => {
      await closePos(app);
      if (!app.failed) expect(await lastBill(app), 'nothing is saved').toBe(before);
      await app.undoSettings();
      await os.home(app);
    });
  });
});
