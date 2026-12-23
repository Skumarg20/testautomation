// TC_SALE_118: Check net Scheme after (enabling /disabling) if it is working properly or not   (P2; scenario SC-060)
// Source: test-cases/library/sales.yaml (old robot steps: Sale Bill Setting panel #aControlRoomSetting, tabs, close button
// only) + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it typed Free 1.5 by hand on Qty 3 instead of letting the 10 + 1
// Half scheme work it out, never looked at the Configuration button, and switched Free Quantity off at the end.
// Test data the script makes itself (fresh names per run): item QA_Item_SALE_118_<time> (Sale Rate 100, M.R.P. 100, deal
// 10 + 1, scheme type Half) and the debtor QA_Party_SALE_118_<time> (os.createParty) in place of QA_Party_Debtor.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: "QA Billing General, any non-chemist trade"). Settings for
// the test (put back by the fixture): Net Scheme (Yes -> No -> Yes), Free Quantity Required in Sale = Yes, Free Deal from -
// Sale = Master.
// Destructive: creates an item and a party; no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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

const RATE = 100;
const FRACTION_VALUES = [round2(0.5 * RATE), round2(0.5 * RATE * 10 / 11)];   // formula 1 / formula 2-3 (TC_SALE_100's sheet)

async function schemeType(app: App, item: string, type: string): Promise<void> {
  await editItem(app, item);
  // QUESTION: the scheme-type field's label / option texts are UNVERIFIED in the sheet; the select after 'Scheme Type' is used
  await app.select('xpath=(//label[contains(normalize-space(.),"Scheme Type") or contains(normalize-space(.),"Deal Type")]/following::select[1])[1]', type, { note: `Scheme type ${type}` });
  await app.sleep(1);
  await saveItem(app);
}

/**
 * Is the Net Scheme 'Configuration' button enabled? Read in the open bill's Sale Bill Setting panel (gear #aControlRoomSetting;
 * the panel is closed again). QUESTION: the button's text / place next to Net Scheme (#txtnetScheme) is not recorded; the
 * first button after the Net Scheme box whose text starts with 'Config' is read.
 */
async function configEnabled(app: App): Promise<boolean> {
  await app.click('#aControlRoomSetting', { note: 'Sale Bill Setting (gear)' });
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  if (!(await app.page.locator('#txtnetScheme:visible').count())) await app.clickText('Advance Setting', { insideModal: true, optional: true });
  if (!(await app.page.locator('#txtnetScheme:visible').count())) await app.clickText('Basic Setting', { insideModal: true, optional: true });
  await app.sleep(1);
  const btn = app.page.locator('xpath=(//*[@id="txtnetScheme"]/following::button[starts-with(normalize-space(.),"Config")])[1]');
  const enabled = await btn.evaluate((b) => !(b as HTMLButtonElement).disabled && !/disabled/.test(b.className)).catch(() => false);
  await app.screenshot(`TC_SALE_118_config_${enabled ? 'on' : 'off'}`);
  await app.note(`Net Scheme box: ${await app.page.locator('#txtnetScheme').first().inputValue().catch(() => '?')}; Configuration enabled: ${enabled}`);
  await app.click('button.itemcontrolClose >> visible=true', { optional: true, note: 'Close the settings panel' });
  await app.sleep(1.5);
  return enabled;
}

/** A new bill for `party` with the item, Qty 15: returns Free and the scheme value of the row. */
async function bill15(app: App, party: string, item: string, create = false): Promise<{ free: number; scheme: number }> {
  if (create) await openBillNewParty(app, party); else await openBill(app, party);
  await pickItemRow(app, 0, item);
  await qtyRate(app, 0, 15);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Net Scheme', note: "'Net Scheme Allowed' question: Yes (when asked)" });
  await leaveLine(app, 1);
  const row = await gridRow(app, 0);
  const rowScheme = col(row, /scheme/i);
  const scheme = rowScheme ? os.num(rowScheme) : (await infoValue(app, 'Scheme Disc.')) ?? 0;
  const out = { free: os.num(row['#free'] || col(row, /^free/i)), scheme: round2(scheme) };
  await app.note(`Qty 15: ${JSON.stringify(out)}; row ${JSON.stringify(row)}`);
  return out;
}

test('Check net Scheme after (enabling /disabling) → Yes: Configuration enabled, Qty 15 = 1 free + value of 0.5 → No: button greyed, only the whole free → back to Yes: the value comes back',
  { tag: ['@TC_SALE_118', '@p2', '@sales', '@scheme'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_118', createsData: true });
  const item = os.freshName('QA_Item_SALE_118');
  const party = os.freshName('QA_Party_SALE_118');

  await test.step('1-2. Open Sale > Bill > Create, party (sheet: QA_Party_Debtor); add the item, Qty 15, Enter; note Free and Scheme Disc.', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Net Scheme = Yes');
    await app.setSetting('Free Quantity Required in Sale = Yes');
    await app.setSetting('Free Deal from - Sale = Master');
    await createItem(app, item, { mrp: RATE, rate: RATE, deal: [10, 1] });
    await schemeType(app, item, 'Half');
    const r = await bill15(app, party, item, true);
    expect.soft(await configEnabled(app), 'Net Scheme = Yes: Configuration button enabled').toBe(true);
    expect.soft(r.free, 'Net Scheme = Yes: Qty 15 gives 1 free').toBe(1);
    expect.soft(FRACTION_VALUES, 'Net Scheme = Yes: + value for the 0.5 fraction (50 formula 1 / 45.45 formula 2-3)').toContain(r.scheme);
  });

  await test.step('3. Press Esc and close without saving', async () => {
    await os.home(app);
  });

  await test.step('4. Open Settings > Advance Setting, set Net Scheme = No; look at the Configuration button', async () => {
    await app.setSetting('Net Scheme = No');
    await openBill(app, party);
    expect.soft(await configEnabled(app), 'Net Scheme = No: Configuration button disabled (greyed)').toBe(false);
    await os.home(app);
  });

  await test.step('5. Open Sale > Bill > Create again, add the item, Qty 15, Enter; note Free and Scheme Disc.', async () => {
    const r = await bill15(app, party, item);
    expect.soft(r.free, 'Net Scheme = No: Qty 15 gives only the whole free (1)').toBe(1);
    expect.soft(r.scheme, 'Net Scheme = No: no value for the fraction').toBe(0);
  });

  await test.step('6. Close without saving; set Net Scheme back to Yes and look at the Configuration button', async () => {
    await os.home(app);
    await app.setSetting('Net Scheme = Yes');
    const r = await bill15(app, party, item);
    expect.soft(await configEnabled(app), 'back to Yes: Configuration button enabled').toBe(true);
    expect.soft(FRACTION_VALUES, 'back to Yes: the fraction value comes back').toContain(r.scheme);
    await os.home(app);
  });
});
