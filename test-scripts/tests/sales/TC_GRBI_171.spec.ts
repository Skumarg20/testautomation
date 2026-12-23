// TC_GRBI_171: Counter Sale: entering 150 in unit 1 shows 10 in unit 2 for conversion 15   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_MU_BOX15_171_<time> (Unit 1st PCS, Unit-2 BOX, conversion 15 =
// "1 BOX = 15 PCS", M.R.P / Sale Rate 150).
// Data notes: company QA Grocery (Multi Unit Required In Sale = Yes is its baseline; No. of unit required = 2 is
// ensured). 'Counter Sale' is No in its baseline: set Yes by the test and put back, as the passing TC_CSAL_114 did.
// Unit cells as the live-verified sale grid of TC_SALE_314: Unit-1 #txt-unitToEnteredValue-0, Unit-2
// col-id unitFromEnteredValue (TODO live: not yet seen in the Counter Sale grid).
// QUESTION: live TC_CSAL_115 shows a Counter Sale line is saved in real time as soon as the item is taken, so the
// sheet's "Esc > Yes to close without saving" may leave the line in the counter (customer 1).
// Destructive: changes 'Counter Sale' (put back); a counter-sale line of the test's own item (see the QUESTION).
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

// ---- Counter Sale (Alt+A), as the passing TC_CSAL_114 (QA Grocery) / TC_CSAL_115 (QA Garment), live 18-Nov-2026:
// 'Counter Sale [Multi Customers]', Cust #txt-Customer-0 = 1, Enter, Enter opens Select Item, the item's gridcell
// (col-id Product) + Enter adds the line (qty 1); line cells itemLinkID / Amount. Live: the line is saved in real time.

/** Sale > Counter Sale (Alt+A), customer 1, Select Item -> `item`: line 1 has the item. */
async function counterSaleWith(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+A', { note: 'Sale > Counter Sale (Alt+A)' });
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  await app.assertValue('#txt-Customer-0', '1', { note: 'Cust 1 is offered on the first line' });
  await app.press('Enter', { target: '#txt-Customer-0', note: 'Customer 1' });
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=${ROW0}//div[@col-id="itemLinkID" and contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
}

/** col-id of the grid column whose header matches `re` (outside windows); '' when none. */
async function colIdOf(app: App, re: RegExp): Promise<string> {
  if (app.failed) return '';
  const heads = await app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
    .filter((h) => !h.closest('ngb-modal-window')).map((h) => [h.getAttribute('col-id') || '', ((h as HTMLElement).innerText || '').trim()]));
  const hit = (heads as string[][]).find(([, t]) => re.test(t));
  return hit ? hit[0] : '';
}

/** Type `value` in the line-1 cell of column `colId` (click the cell, its editor #txt-<colId>-0, Enter). */
async function cellType(app: App, colId: string, value: number, note: string): Promise<void> {
  await app.click(`xpath=(${ROW0}//div[@col-id="${colId}"])[1]`, { note });
  await app.sleep(1);
  await typeIn(app, `#txt-${colId}-0`, value);
  await app.press('Enter', { target: `#txt-${colId}-0`, note: `${note} ${value}` });
  await app.sleep(2);
}

test('Counter Sale: entering 150 in unit 1 shows 10 in unit 2 for conversion 15',
  { tag: ['@TC_GRBI_171', '@p2', '@sales', '@counter-sale', '@multiunit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_171', createsData: true });
  const item = os.freshName('QA_MU_BOX15_171');
  const conv = 15;

  await test.step('Preconditions: QA Grocery, Counter Sale enabled; Multi Unit = Yes, No. of unit required = 2; PCS / BOX 15 item', async () => {
    await app.useCompany(GROCERY);
    await app.assertSetting('Multi Unit Required In Sale = Yes');
    await app.ensureSetting('Multi Unit Required In Sale > No. of unit required = 2');
    await app.ensureSetting('Counter Sale = Yes');
    await createItem(app, item, { unit1: 'PCS', unit2: 'BOX', conv, mrp: 150, rate: 150 });
  });

  await test.step('1-2. Open Sale > Counter Sale; Add the conversion-15 item', async () => {
    await counterSaleWith(app, item);
  });

  await test.step('3. In the unit-1 quantity cell type 150, Enter', async () => {
    await cellType(app, 'unitToEnteredValue', 150, 'Unit-1 quantity');
  });

  await test.step("4. Read the other unit's quantity cell", async () => {
    const row = await gridRow(app, 0);
    await app.note(`Counter Sale line 1: ${JSON.stringify(row)}`);
    await app.screenshot('TC_GRBI_171');
    if (app.failed) return;
    expect(row.unitFromEnteredValue, 'the other unit cell has a value').toBeTruthy();
    expect(os.num(row.unitFromEnteredValue), 'The other unit shows 10 (150 / 15); no other / stale value is picked').toBe(150 / conv);
  });

  await app.cleanup(async () => {
    await test.step('5. Esc > Yes to close without saving', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close: Yes (when asked)' });
      await app.sleep(1.5);
      await os.home(app);
      await app.undoSettings();   // Counter Sale back to No
    });
  });
});
