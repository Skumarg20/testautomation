// TC_SALE_018: Ledger special discount 1, 2, volume, all appear on a new bill   (P2; scenarios LD-04..08 of chemist-sale-bill.md)
// Source: test-cases/library/sales.yaml (old robot steps: menu path and selectors only) + backend/config/case_details.json
// (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used the shared ledger QA_Party_Disc and QA_Item_GST12, typed
// only the all-three run, and never compared the bill with a Cash Account bill.
// Test data the script makes itself (fresh names per run): debtor QA_Party_SALE_018_<time> (Create/F2 in Select Party,
// Station Others) and item QA_Item_SALE_018_<time> with a stocked batch (lib/testData.buyBatch) for the special-rate row.
// Data notes: company QA Chemist (the sheet). Settings 'Party Wise Special Discount' = Yes for the test (put back by the
// fixture). Values 4 / 4 / 4 are the sheet's (1 + FIXED_OFFSET 3).
// Destructive: creates a ledger, an item and a purchase bill (test data); the special-rate row is cleared at the end;
// no sale bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

// ---------------------------------------------------------------- local sale-bill helpers (no lib helper reads the bill grid by its headers)
// Selectors: lib/outstandingSteps.ts (Alt+N, Select Party, Select Item, F10, home), gst/TC_GST_026 (passed: Tax Info
// 'CGST' + next div, 'Invoice Value : 112.00', batch window 'Closing Qty.'), sales/TC_CHEM_061 (chemist bill: date, Cash
// Account, Barcode cell, #txt-unitToEnteredValue-0), masters/TC_CMAS_063 + lib/testData.ts (Create Item).
const ROWCELL = (r: number, col: string) => `xpath=(//div[@row-index="${r}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;

/** Header text -> cell text of row `r` of a grid (the bill grid, or the top open window's grid when `inModal`). */
async function gridRow(app: App, r: number, inModal = false): Promise<Record<string, string>> {
  return app.page.evaluate(({ r, inModal }) => {
    const root = inModal
      ? [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length).pop()
      : document.body;
    if (!root) return {};
    const head: Record<string, string> = {};
    root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (!inModal && h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) head[h.getAttribute('col-id')!] = t;
    });
    const out: Record<string, string> = {};
    root.querySelectorAll(`[role=row][row-index="${r}"]`).forEach((row) => {
      if (!inModal && row.closest('ngb-modal-window')) return;
      row.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const v = ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        out[head[id] || id] = v;
        out['#' + id] = v;
      });
    });
    return out;
  }, { r, inModal });
}

/** Every row of the top open window's grid (header text -> cell text). */
async function modalRows(app: App): Promise<Record<string, string>[]> {
  const out: Record<string, string>[] = [];
  for (let r = 0; r < 30; r++) {
    const row = await gridRow(app, r, true);
    if (!Object.keys(row).length) break;
    out.push(row);
  }
  return out;
}

/** The value of the first header matching `re` ('' when there is none). */
function col(row: Record<string, string>, re: RegExp): string {
  const k = Object.keys(row).find((h) => re.test(h));
  return k ? row[k] : '';
}

/** Invoice Value of the open bill (footer 'Invoice Value : 1,120.00'). */
async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText().catch(() => '');
  return os.num(t.replace(/^[^:]*:/, ''));
}

/** A figure of the Tax Info / Discount Info panels: the div after the div whose text is `label` (as TC_GST_026);
 *  null when the label is not on the screen. */
async function infoValue(app: App, label: string): Promise<number | null> {
  const loc = app.page.locator(`xpath=(//div[normalize-space()="${label}"]/following-sibling::div[1])[1]`);
  if (!(await loc.count().catch(() => 0))) return null;
  return os.num(await loc.innerText().catch(() => ''));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Quantity box of row `r`: chemist / batch grids use 'unitToEnteredValue', the others 'quantity'. */
async function qtyBox(app: App, r: number): Promise<string> {
  for (const id of [`#txt-unitToEnteredValue-${r}`, `#txt-quantity-${r}`]) {
    if (await app.page.locator(`${id}:visible`).count().catch(() => 0)) return id;
  }
  return `#txt-quantity-${r}`;
}

/** Row `r`: open Select Item, search `item`, take it; the batch window (when it opens) takes the row `batch` (or the first). */
async function pickItemRow(app: App, r: number, item: string, batch?: string): Promise<void> {
  if (!(await app.page.locator(`#txt-itemLinkID-${r}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: `Open Select Item on row ${r + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    if (batch) {
      await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${batch}"]`, { insideModal: true, note: `Batch ${batch}` });
    }
    await app.press('Enter', { note: batch ? `Take batch ${batch}` : 'Batch window: take the highlighted batch' });
    await app.sleep(2);
  }
  await app.assertVisible(`xpath=//div[@row-index="${r}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Row ${r + 1} is ${item}` });
}

/** Row `r`: quantity `qty` (Enter); `rate`: the Rate typed over (Enter), else kept (Enter). */
async function qtyRate(app: App, r: number, qty: number, rate?: number): Promise<void> {
  const q = await qtyBox(app, r);
  if (!(await app.page.locator(`${q}:visible`).count().catch(() => 0))) {
    await app.click(ROWCELL(r, q.includes('unitTo') ? 'unitToEnteredValue' : 'quantity'), { note: `Qty cell of row ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: q });
  await app.fill(q, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  // a stock alert on a new item (no stock in this company) is answered and the line goes on
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'tock', note: 'Stock alert (when shown): Yes' });
  if (await app.page.locator(`#txt-free-${r}:focus`).count().catch(() => 0)) {
    await app.press('Enter', { target: `#txt-free-${r}`, note: 'Free: as the app filled it' });
    await app.sleep(1.5);
  }
  if (rate !== undefined) {
    await app.press('Control+a', { target: `#txt-salePurchaseRate-${r}` });
    await app.fill(`#txt-salePurchaseRate-${r}`, rate, { note: `Rate ${rate}` });
  }
  await app.press('Enter', { target: `#txt-salePurchaseRate-${r}`, optional: true, note: rate !== undefined ? `Rate ${rate}` : 'Rate as offered' });
  await app.sleep(1.5);
}

/** Leave the line (the next row's Product cell) so the totals are worked out. */
async function leaveLine(app: App, next: number): Promise<void> {
  await app.click(ROWCELL(next, 'itemLinkID'), { optional: true, note: `Row ${next + 1}: totals are worked out` });
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty row' });
  await app.sleep(1);
}

/** New sale bill (Alt+N) for `party` (picked in Select Party; Cash Account: the date is accepted with Enter). */
async function openBill(app: App, party: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.sleep(4);
  if (party === 'Cash Account' && !(await os.seen(app, 'Select Party'))) {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill date (closes the preferences popup)' });
    await app.press('Enter', { note: 'Accept today; Cash Account fills in' });
    await app.sleep(2);
  } else {
    await app.waitText('Select Party');
    await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/** In an open Select Party window: create the debtor `party` (Create/F2) and take it (os.createParty), or take it. */
async function openBillNewParty(app: App, party: string): Promise<void> {
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/**
 * Master > Item (Alt+I) > Create/F2: a NEW item `name` (Unit PCS, the first HSN, a tax category matching `tax`, Company
 * Others, no opening stock), with M.R.P. / Sale Rate / deal typed when given. Steps of lib/testData.ensureItem.
 * Returns the tax category the form shows.
 */
async function createItem(app: App, name: string, o: { tax?: RegExp; mrp?: number; rate?: number; deal?: [number, number]; barcode?: string; unit2?: [string, number] } = {}): Promise<string> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  if (o.unit2) {
    // Unit-2 and its conversion (1 Unit-2 = n PCS), as purchase/TC_CPUR_050 (verified 19-Nov-2026)
    await app.click('#secUnit', { note: 'Unit-2' });
    await app.fill('#secUnit', o.unit2[0], { note: `Unit-2 ${o.unit2[0]}` });
    await app.press('Enter');
    await app.click('#txtunitConversion', { note: 'Conversion' });
    await app.press('Control+a');
    await app.fill('#txtunitConversion', o.unit2[1], { note: `1 ${o.unit2[0]} = ${o.unit2[1]} PCS` });
    await app.assertValue('#txtunitConversion', o.unit2[1]);
  }
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  if (o.tax) {
    // the row of the wanted rate (typing the name key by key picked another category live, TC_CMAS_063)
    const src = o.tax.source.replace(/\\/g, '');
    await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][contains(normalize-space(),"${src}")])[1]`, { insideModal: true, optional: true, note: `Tax category with ${src}` });
  }
  await app.press('Enter', { note: 'Take the tax category' });
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'taxCategory', { note: 'Tax category chosen' });
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  if (o.mrp !== undefined) await app.fill('#txtmrp', o.mrp, { note: `M.R.P. ${o.mrp}` });
  if (o.rate !== undefined) await app.fill('#txtratea', o.rate, { note: `Sale Rate ${o.rate}` });
  if (o.deal) {
    // deal boxes of the item form as the old AI script of TC_SALE_100 named them (#txtFree = deal qty, #txtScheme = free)
    await app.fill('#txtFree', o.deal[0], { note: `Deal ${o.deal[0]}` });
    await app.fill('#txtScheme', o.deal[1], { note: `+ ${o.deal[1]} free` });
  }
  if (o.barcode) {
    // Barcode box of the item form (Barcode Management = Yes; sales/TC_074)
    await app.fill('#txtBarcode', o.barcode, { note: `Barcode ${o.barcode}` });
    await app.press('Tab', { target: '#txtBarcode' });
    await app.sleep(1);
  }
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
  return tax;
}

/** Master > Item (Alt+I): search `name` and open its Edit (pencil): 'Modify Item' (steps of sales/TC_074). */
async function editItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input#searchItems', name, { note: `Search ${name}` });
  await app.sleep(3);
  const cellX = `//div[@role="row"]//div[@col-id="Product" and normalize-space()="${name}"]`;
  await app.click(`xpath=${cellX}`, { note: `Select the ${name} row` });
  await app.click(`xpath=//div[@role="row"][@row-index=${cellX}/ancestor::div[@role="row"][1]/@row-index]//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', name, { note: `The form is ${name}` });
}

/** F10 Update of the open Modify Item form; returns the toasts seen. */
async function saveItem(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('#btnSave', { note: 'F10 Update' });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirmation (when asked): Yes' });
  await app.sleep(2);
  const said = await toasts();
  await app.note(`Item save said: ${said || '(no toast read)'}`);
  await os.home(app);
  return said;
}
// ---------------------------------------------------------------- end of the local helpers

const COMPANY = 'QA Chemist';

/** A NEW debtor `party`: Alt+N, the date (Enter), Select Party > Create/F2 (os.createParty); the bill is left unsaved. */
async function newDebtor(app: App, party: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N): only to reach Select Party > Create/F2' });
  await app.sleep(4);
  await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, unlessText: 'Select Party', note: 'Bill date' });
  await app.press('Enter', { optional: true, unlessText: 'Select Party', note: 'Accept today' });
  await app.waitText('Select Party');
  await os.createParty(app, party);
  await os.home(app);
}

/** Steps 2-6: Alt+L, the party's Edit, Station Others when empty, Others tab > Special, the item's row: Discount1 / Discount2 /
 *  VDisc ('' = blank), Enter on BanDisc, OK, Update. Returns the toasts of the Update. */
async function setSpecial(app: App, party: string, item: string, d1: string, d2: string, vd: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Ledger (Alt+L)' });
  await app.sleep(3);
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', party, { note: `Search ${party}` });
  await app.sleep(2.5);
  await app.click(`xpath=//div[@role="row"][.//*[normalize-space()="${party}"]]//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${party}` });
  await app.sleep(3);
  if (!((await app.page.locator('#ddlstation').inputValue().catch(() => 'x')) || '').trim()) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(2);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  await app.clickText('Others', { note: 'Others tab' });
  await app.sleep(1);
  await app.click('#btnSpec', { note: 'Special (special rate) button' });
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[contains(@placeholder,"Search")]', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="${item}"]]//div[@col-id="Discount1"]`, { insideModal: true, note: `${item}: Discount1` });
  for (const [name, v] of [['Discount1', d1], ['Discount2', d2], ['VDisc', vd]]) {
    await app.press('Control+a');
    if (v) await app.press(v, { note: `${name} = ${v}` }); else await app.press('Backspace', { note: `${name} blank` });
    await app.press('Enter');
    await app.sleep(0.5);
  }
  await app.press('Enter', { note: 'Enter on the last column (BanDisc)' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]', { insideModal: true, note: 'OK' });
  await app.sleep(1);
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[contains(normalize-space(),"Update")]', { note: 'Update' });
  await app.waitText('Record updated successfully');
  const said = await toasts();
  await os.home(app);
  return said;
}

/** Steps 7-9: new bill for `party`, row 1 = item, Qty 1; returns Disc 1.% / Disc 2.% / volume discount / rate / amount. */
async function billRow(app: App, party: string, item: string): Promise<{ d1: number; d2: number; vd: number; rate: number; amount: number }> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill (Alt+N)' });
  await app.sleep(4);
  if (party !== 'Cash Account') {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, unlessText: 'Select Party', note: 'Bill date' });
    await app.press('Enter', { optional: true, unlessText: 'Select Party', note: 'Accept today' });
    await app.waitText('Select Party');
    await os.pickParty(app, party);
  } else {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill date' });
    await app.press('Enter', { note: 'Accept today: Cash Account' });
    await app.sleep(2);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await pickItemRow(app, 0, item);
  await qtyRate(app, 0, 1);
  await leaveLine(app, 1);
  const row = await gridRow(app, 0);
  await app.note(`Row 1 for ${party}: ${JSON.stringify(row)}`);
  return {
    d1: os.num(row['#discount1'] || col(row, /^disc\s*1/i)),
    d2: os.num(row['#discount2'] || col(row, /^disc\s*2/i)),
    vd: os.num(row['#volumediscount'] || col(row, /vol/i)),
    rate: os.num(row['#salePurchaseRate'] || col(row, /^rate/i)),
    amount: os.num(row['#tmp_amount'] || row['#amount'] || col(row, /^amount/i)),
  };
}

test('Ledger special discount 1, 2, volume, all appear on a new bill → special row on a new party for a new item → Disc 1.% / Disc 2.% / volume = 4 alone and together → Cash Account gets none',
  { tag: ['@TC_SALE_018', '@p2', '@sales', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_018', createsData: true });
  const party = os.freshName('QA_Party_SALE_018');
  const item = os.freshName('QA_Item_SALE_018');

  await test.step('1. Log in and open QA Chemist', async () => {
    await app.useCompany(COMPANY);
    // QUESTION: the sheet names the switch by its stored value 'T'; 'Yes' is assumed to be its label in the Control Room list
    await app.setSetting('Party Wise Special Discount = Yes');
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: 'QA_B18', mmyy: '1228', qty: 20, supplier: 'QA_SUPPLIER' });
    await newDebtor(app, party);
  });

  const runs: { name: string; d1: string; d2: string; vd: string }[] = [
    { name: 'only Discount1 (LD-04)', d1: '4', d2: '', vd: '' },
    { name: 'only Discount2 (LD-05)', d1: '', d2: '4', vd: '' },
    { name: 'only VDisc (LD-06/07)', d1: '', d2: '', vd: '4' },
    { name: 'all three (LD-08)', d1: '4', d2: '4', vd: '4' },
  ];
  let all = { d1: 0, d2: 0, vd: 0, rate: 0, amount: 0 };

  await test.step('2-6. Press Alt+L, search the test party, Edit; Station "Others" if empty; Others tab > Special; in the row of the test item type Discount1 = 4, Discount2 = 4 and VDisc = 4 (Enter after each cell, Enter on BanDisc); OK, Update; read the message', async () => {
    // expected 1: setSpecial waits for "Record updated successfully" after Update (the step fails when it does not show)
    const said = await setSpecial(app, party, item, '4', '', '');
    await app.note(`Update said: ${said || '(message read on the screen)'}`);
  });

  await test.step('7-10. Press Alt+N, pick the party, row 1 the item with Qty 1; read Disc 1.%, Disc 2.% and the volume discount; repeat with only one discount filled at a time (only Discount1, only Discount2, only VDisc) and with all three (LD-04..08)', async () => {
    for (const run of runs) {
      if (run !== runs[0]) await setSpecial(app, party, item, run.d1, run.d2, run.vd);
      const r = await billRow(app, party, item);
      await app.note(`${run.name}: ${JSON.stringify(r)}`);
      expect.soft(r.d1, `${run.name}: Disc 1.%`).toBe(run.d1 ? 4 : 0);
      expect.soft(r.d2, `${run.name}: Disc 2.%`).toBe(run.d2 ? 4 : 0);
      expect.soft(r.vd, `${run.name}: volume discount`).toBe(run.vd ? 4 : 0);
      if (run === runs[3]) all = r;
      await os.home(app);
    }
    expect(all.rate, 'the all-three row has a rate').toBeGreaterThan(0);
    expect(all.amount, 'with all three set the line amount is reduced by these discounts (below Rate x 1)').toBeLessThan(all.rate);
  });

  await test.step('(expected 4) A bill for a different party (Cash Account) does NOT get these discounts', async () => {
    const cash = await billRow(app, 'Cash Account', item);
    expect.soft(cash.d1, 'Cash Account: Disc 1.% stays 0').toBe(0);
    expect.soft(cash.d2, 'Cash Account: Disc 2.% stays 0').toBe(0);
    expect.soft(cash.vd, 'Cash Account: volume discount stays 0').toBe(0);
  });

  await test.step('11. Press Esc and answer Yes to leave the bill unsaved; clear the special rate row on the ledger afterwards', async () => {
    await os.home(app);
    await setSpecial(app, party, item, '', '', '');
  });
});
