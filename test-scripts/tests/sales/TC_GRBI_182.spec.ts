// TC_GRBI_182: Bill Direct print After Save = Yes prints the POS bill without the print prompt   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_DP_182_<time> (unit PCS, M.R.P / Sale Rate 50) and two POS
// bills of it, deleted at the end.
// Data notes: company QA Grocery. 'POS?' = Yes is one-way: the library sets it only in a run allowed to
// (ALLOW_ONE_WAY_SETTINGS), else the test is SKIPPED at that precondition. 'Bill Direct print After Save'
// (select#ddl4105, CR 4105, baseline No) is set Yes, then No, and put back.
// How "the print step" is seen (as TC_CSAL_150): window.print is replaced, in the page and in every frame made later,
// by a counter, so a direct print is counted and no real print dialog opens (sheet: a PDF printer / preview only);
// the print prompt is the 'Select Format' window (select#format). WhatsApp / SMS / e-mail requests are blocked.
// Destructive: saves two POS bills (deleted at the end) and changes 4105 (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Frame, Page } from '@playwright/test';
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

const STUB_PRINT = `(() => { try { const w = window; const top = w.top || w; if (!w.__mbOrigPrint) w.__mbOrigPrint = w.print; w.print = () => { top.__mbPrints = (top.__mbPrints || 0) + 1; }; } catch (e) {} })()`;
const UNSTUB_PRINT = `(() => { try { if (window.__mbOrigPrint) { window.print = window.__mbOrigPrint; delete window.__mbOrigPrint; } } catch (e) {} })()`;

/** Replace window.print (page and every frame made from now on) by a counter; the returned function puts it back. */
async function stubPrints(page: Page): Promise<() => Promise<void>> {
  const h = (f: Frame) => { f.evaluate(STUB_PRINT).catch(() => undefined); };
  page.on('frameattached', h);
  page.on('framenavigated', h);
  for (const f of page.frames()) h(f);
  await page.evaluate(STUB_PRINT).catch(() => undefined);
  return async () => {
    page.off('frameattached', h);
    page.off('framenavigated', h);
    await page.evaluate(UNSTUB_PRINT).catch(() => undefined);
  };
}
const prints = (app: App) => app.page.evaluate(() => (window as unknown as { __mbPrints?: number }).__mbPrints || 0).catch(() => 0);
const printPrompt = (app: App) => app.page.locator('ngb-modal-window select#format').isVisible().catch(() => false);

test('Bill Direct print After Save = Yes prints the POS bill without the print prompt',
  { tag: ['@TC_GRBI_182', '@p2', '@sales', '@pos', '@print'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_182', createsData: true });
  const item = os.freshName('QA_Item_DP_182');
  const bills: string[] = [];
  let before = '';
  let unstub: () => Promise<void> = async () => undefined;

  /** Bill one item in POS, F10, then watch ~12 s: the print prompt and direct print calls. */
  const billAndWatch = async (): Promise<{ prompt: boolean; printed: number; said: string }> => {
    await openPos(app);
    await posPick(app, item);
    if (!app.failed) await app.page.evaluate(() => { (window as unknown as { __mbPrints?: number }).__mbPrints = 0; }).catch(() => undefined);
    const said = await posSave(app);
    let prompt = false;
    let printed = 0;
    for (let i = 0; i < 24 && !app.failed && !prompt && !printed; i++) {
      await app.page.waitForTimeout(500);
      prompt = await printPrompt(app);
      printed = await prints(app);
    }
    await app.sleep(2);
    prompt = prompt || await printPrompt(app);
    printed = await prints(app);
    await app.note(`After the save: print prompt ${prompt ? 'shown' : 'not shown'}, direct print calls ${printed}`);
    await app.screenshot(`TC_GRBI_182_after_save_${bills.length + 1}`);
    await closePos(app);
    const no = await lastBill(app);
    if (no && no !== before && !bills.includes(no)) bills.push(no);
    return { prompt, printed, said };
  };

  await test.step("Preconditions: QA Grocery; POS? = Yes; 'Bill Direct print After Save' (CR 4105) = Yes; an item with stock", async () => {
    await app.useCompany(GROCERY);
    await blockMessages(app);
    await app.ensureSetting('POS? = Yes');
    await app.ensureSetting('Bill Direct print After Save = Yes');
    await createItem(app, item, { unit1: 'PCS', mrp: 50, rate: 50 });
    before = await lastBill(app);
    if (!app.failed) unstub = await stubPrints(app.page);
  });

  await test.step('1-3. Open Sale > POS, add one item; Press F10 (Save) and complete the save; Watch what happens after the save message', async () => {
    const r = await billAndWatch();
    if (app.failed) return;
    expect(r.said, 'the bill is saved').toMatch(/Saved Successfully/i);
    expect(r.prompt, '4105 = Yes: no print prompt').toBe(false);
    expect(r.printed, '4105 = Yes: the bill goes straight to the print step after the save message').toBeGreaterThan(0);
  });

  await test.step('4. Control Room: set 4105 = No, Save, refresh', async () => {
    await app.setSetting('Bill Direct print After Save = No');
    await app.reload();
    if (!app.failed) { await unstub(); unstub = await stubPrints(app.page); }   // the reload dropped the stub: set it again
  });

  await test.step('5-6. Bill one item in POS again and press F10; Watch what happens after the save', async () => {
    const r = await billAndWatch();
    if (app.failed) return;
    expect(r.said, 'the bill is saved').toMatch(/Saved Successfully/i);
    expect(r.printed, '4105 = No: the bill is saved without printing directly').toBe(0);
  });

  await app.cleanup(async () => {
    await unstub();
    await closePos(app);
    for (const no of bills) await deleteSaleBill(app, no, '50.00');
    await app.undoSettings();
    await unblockMessages(app);
    await os.home(app);
  });
});
