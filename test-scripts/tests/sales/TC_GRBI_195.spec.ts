// TC_GRBI_195: POS save with no bill series selected does nothing (multi series)   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW grocery item QA_Item_SER_195_<time> (unit PCS, M.R.P / Sale Rate 80) and
// one POS bill of it (cash, step 7), deleted at the end.
// Data notes: company QA Grocery. 'POS?' = Yes is one-way: the library sets it only in a run allowed to
// (ALLOW_ONE_WAY_SETTINGS), else the test is SKIPPED at that precondition. 'Multi Series' (CR 2320, baseline No) is
// set Yes and put back. The series prompt is read as the Sale Bill's 'Select Series' window (TC_SALE_258, live).
// QUESTION: the sheet needs "at least two sale series" in QA Grocery; the QA Grocery baseline has no series data and
// no library step makes a sale series, so the test asserts that the prompt lists two or more series (it fails if
// they are missing - the data must be made then).
// QUESTION (sheet, UNVERIFIED): how the POS screen chooses a series after the prompt was closed; the script uses the
// first control after a 'Series' label on the POS screen and takes its first series. "Saves with that series'
// number" is asserted as: the new bill's row in Sale > Bill list shows the chosen series.
// Destructive: saves one POS bill (deleted at the end); changes Multi Series (put back).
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

const SERIES_BOX = 'xpath=(//*[not(ancestor::ngb-modal-window)][contains(normalize-space(text()),"Series")]/following::*[self::select or self::input][1])[1]';

test('POS save with no bill series selected does nothing (multi series)',
  { tag: ['@TC_GRBI_195', '@p3', '@sales', '@pos', '@series'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_195', createsData: true });
  const item = os.freshName('QA_Item_SER_195');
  let before = '';
  let bill = '';
  let series = '';

  await test.step('Preconditions: QA Grocery; POS? = Yes; Multi Series (CR 2320) = Yes, with at least two sale series; a grocery item', async () => {
    await app.useCompany(GROCERY);
    await blockMessages(app);
    await app.ensureSetting('POS? = Yes');
    await app.ensureSetting('Multi Series = Yes');
    await createItem(app, item, { unit1: 'PCS', mrp: 80, rate: 80 });
    before = await lastBill(app);
  });

  await test.step('1. Open Sale > POS (the Point of Sale screen opens with Mobile, Name and Date fields and the category-wise item list on the right)', async () => {
    await os.home(app);
    await app.openScreen('sale_pos', { note: 'Sale > POS' });
    await app.waitText('Select Series', { note: 'the series prompt opens' });
    await app.sleep(2);
    if (app.failed) return;
    const names = (await app.page.locator('ngb-modal-window:visible [role=row][row-index]').allInnerTexts().catch(() => [] as string[]))
      .map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
    await app.note(`Series offered: ${names.join(' | ')}`);
    expect(names.length, 'at least two sale series (precondition)').toBeGreaterThanOrEqual(2);
  });

  await test.step('2. When the series prompt opens, close it with Esc without choosing a series', async () => {
    await app.press('Escape', { note: 'Esc: no series chosen' });
    await app.sleep(2);
    await app.assertNotVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Select Series")]]', { note: 'the prompt is closed' });
  });

  await test.step('3-4. Pick the item from the item list on the right (or type / scan its name or barcode); In the cart row keep Qty = 1 and the Rate shown', async () => {
    await posPick(app, item);
    const row = await posRow(app, item);
    await app.note(`Cart row: ${JSON.stringify(row)}`);
    if (!app.failed) expect(os.num(cellOf(row, /^(qty|quantity)/i)), 'Qty 1').toBe(1);
  });

  await test.step('5. Click Save (or press F10) and wait 3 seconds', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 Save with no series' });
    await app.sleep(3);
    await app.screenshot('TC_GRBI_195_no_series');
    if (app.failed) return;
    const windows = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ').replace(/\s+/g, ' ').trim();
    const said = await toasts();
    await app.note(`After F10: toasts ${said || '(none)'}; windows ${windows || '(none)'}`);
    expect(said, 'With no series: no message').toBe('');
    expect(windows, 'With no series: no payment window').not.toMatch(/Mode Of Payment/i);
    expect(windows, 'With no series: no window at all').toBe('');
  });

  await test.step('6. Open Sale > Bill list (Alt+M) and look for a new bill', async () => {
    // the list is read in a second tab so the unsaved POS bill stays open for step 7
    if (app.failed) return;
    const tab = await app.page.context().newPage();
    try {
      await tab.goto(app.page.url().replace(/(https?:\/\/[^/]+).*/, '$1/dashboard'));
      await tab.waitForTimeout(4000);
      await tab.keyboard.press('Alt+M');
      await tab.getByText('GST Invoice List').first().waitFor({ timeout: 20000 });
      await tab.waitForTimeout(4000);
      // the newest Bill No. as lib/invoiceDesignSteps.newestBillNo reads it
      const newest = (await tab.locator('div[row-index="0"] [col-id="entryNo"]').first().innerText().catch(() => '')).trim();
      await app.note(`Sale > Bill list, newest bill: ${newest || '(none)'} (before: ${before || '(none)'})`);
      expect(newest, 'no new bill in the list').toBe(before);
    } finally {
      await tab.close().catch(() => undefined);
    }
  });

  await test.step("7. Back in POS select a series, click Save again and finish payment in Cash", async () => {
    await app.click(SERIES_BOX, { note: 'the series control of the POS screen' });
    await app.sleep(2);
    if (!app.failed && await app.page.getByText('Select Series').first().isVisible().catch(() => false)) {
      series = (await app.page.locator('ngb-modal-window:visible [role=row][row-index="0"]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      await app.press('Enter', { note: 'Select Series: the first series' });
    } else if (!app.failed && await app.page.locator(SERIES_BOX).evaluate((e) => e.tagName === 'SELECT').catch(() => false)) {
      series = await app.page.locator(SERIES_BOX).evaluate((e) => {
        const s = e as HTMLSelectElement;
        const o = [...s.options].find((x) => x.value && x.text.trim());
        return o ? o.text.trim() : '';
      });
      await app.select(SERIES_BOX, series, { note: `Series ${series}` });
    }
    await app.note(`Series chosen: ${series || '(none)'}`);
    if (!app.failed) expect(series, 'a series is chosen').not.toBe('');
    const said = await posSave(app);
    if (!app.failed) expect(said, 'After a series is selected the bill saves').toMatch(/Saved Successfully/i);
    await closePos(app);
    bill = await lastBill(app);
    if (!app.failed) expect(bill, 'a new bill is listed').not.toBe(before);
    await app.press('Alt+M', { note: 'Sale > Bill list (Alt+M)' });
    await app.waitText('GST Invoice List');
    await app.sleep(3);
    const row = app.failed ? '' : (await app.page.locator(`xpath=${listRowX(bill)}`).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    await app.note(`New bill row: ${row}`);
    await app.screenshot('TC_GRBI_195_saved');
    if (!app.failed) expect(row, "the bill saves with that series' number").toContain(series.split(' ')[0]);
    await os.home(app);
  });

  await app.cleanup(async () => {
    await closePos(app);
    if (bill && bill !== before) await deleteSaleBill(app, bill, '80.00');
    await app.undoSettings();
    await unblockMessages(app);
    await os.home(app);
  });
});
