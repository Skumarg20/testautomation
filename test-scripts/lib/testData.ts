/**
 * Test data that a case needs, created when it is missing in the QA company (owner's standing rule, 15-Dec-2026:
 * "data nahi hai ya missing hai to create kr lo" - the script creates it itself, nobody is asked). Every ensure*
 * looks first and creates only what is absent, so a rerun reuses what an earlier run made. The case's own steps and
 * expected results are not touched.
 *
 * Screens and keys as seen live (MargBooks 4.3.617.b): Create Item fields as in masters/TC_CMAS_063 (passed
 * 15-Dec-2026); supplier creation from Select Party as outstandingMoreSteps.createSupplier (passed 14-Dec-2026);
 * purchase entry as purchaseSteps (newPurchaseBill, pickItem, newBatch, expiry, cell, savePurchaseBill).
 */
import type { App } from './app';
import * as pur from './purchaseSteps';
import { createSupplier } from './outstandingMoreSteps';

const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+h', { note: 'Dashboard' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Item `item` in the Item List; created (Unit PCS, the first HSN, a GST tax category, Company Others, no opening
 *  stock) when it is not there. Returns true when it was created now. */
export async function ensureItem(app: App, item: string, company = 'Others', rates: { mrp?: number; rateA?: number; tax?: false } = {}): Promise<boolean> {
  if (app.pendingFailure) return false;
  await home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  if (await app.page.locator(itemRow(item)).count()) {
    await app.note(`TEST DATA: item ${item} is there`);
    await home(app);
    return false;
  }
  await app.note(`TEST DATA: item ${item} is missing in this company: creating it`);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  // Live 1-Jan-2027 (pre, data setup of QA_Item_GST5 in QA GST Chemist): F2 left the Item List as it was (#txtProduct
  // never came): the list's own 'Create/F2' button is clicked then. Nothing is done when the form is open.
  if (!(await app.page.locator('#txtProduct').first().isVisible().catch(() => false))) {
    await app.click('xpath=//button[contains(normalize-space(.),"Create")][not(ancestor::ngb-modal-window)] >> visible=true',
      { optional: true, note: "Create Item form not open after F2: the list's 'Create/F2' button" });
    await app.sleep(3);
  }
  // Item Code shown (setting Item Code Required) and empty: give it the name
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', company, { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${company}"]`, { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', company);
  // rates when the caller needs them (21-Dec-2026: os.ITEM at M.R.P. 60 / Rate A 50 in a new company of login 2)
  if (rates.mrp !== undefined) await app.fill('#txtmrp', String(rates.mrp), { note: `M.R.P. ${rates.mrp}` });
  if (rates.rateA !== undefined) await app.fill('#txtratea', String(rates.rateA), { note: `Rate A ${rates.rateA}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await home(app);
  // A catalogue item (lib/qa_data.json) gets the catalogue's Tax Category: the form above takes the first one of the
  // list. Live 1-Jan-2027 (pre, QA GST Chemist): FE_CR_019 made QA_Item_GST5 here with 'GST Sale - 12%', and
  // TC_PUR_080 then billed 12% on it. Only for an item made now; an item that was there is never changed here.
  if (rates.tax !== false) {
    const { catalogue } = await import('./qaData');
    const tax = catalogue().items?.[item]?.tax;
    if (tax) {
      try {
        await ensureItemTax(app, item, tax);
      } catch (e) {
        if (await app.page.locator('#taxxCategory').count().catch(() => 0)) throw e;
        await app.note(`TEST DATA: ${item}: this company has no Tax Category box (no GST): the item is kept without one`);
        await app.press('Escape', { optional: true });
        await home(app);
      }
    }
  }
  return true;
}

/**
 * Item `item` (already in the Item List) has Tax Category `category` (e.g. 'GST Sale - 18%'): Item List -> Edit (F3)
 * -> 'Modify Item' -> read #taxxCategory; when it differs, the category is picked from its suggestion list
 * (#taxxCategory as gst/TC_CACC_065) and the item is saved, then reopened to check it. Returns true when it was changed.
 * Why: ensureItem takes "a tax category" (the first of the list) when it creates an item, so a QA_Item_GST18 made by
 * it can carry another rate. Live 19-Dec-2026 (TC_PUR_028 probe, QA GST Billing General): QA_Item_GST18 had
 * 'GST Sale - 12%', HSN 12345678, and the purchase return charged CGST 6% + SGST 6% on it.
 */
export async function ensureItemTax(app: App, item: string, category: string): Promise<boolean> {
  if (app.pendingFailure) return false;
  const open = async () => {
    await home(app);
    await app.press('Alt+i', { note: 'Item List' });
    await app.waitText('Item List');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
    await app.sleep(3);
    await app.click(`${itemRow(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
    await app.click(`${itemRow(item)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit (F3) ${item}` });
    await app.waitText('Modify Item');
    await app.sleep(3);
  };
  const close = async () => {
    await app.press('Escape', { note: 'Esc: close Modify Item' });
    await app.sleep(1);
    await home(app);
  };
  await open();
  const now = await app.readValue('#taxxCategory', 'itemTaxCategory', { note: `Tax Category of ${item}` });
  if (now.trim() === category) {
    await app.note(`TEST DATA: ${item} has Tax Category ${category}`);
    await close();
    return false;
  }
  await app.note(`TEST DATA: ${item} has Tax Category '${now.trim()}', not '${category}': setting ${category}`);
  await app.click('#taxxCategory', { note: 'Tax Category' });
  await app.press('Control+a', { target: '#taxxCategory' });
  await app.fill('#taxxCategory', category.replace(/%$/, ''), { note: `Tax Category: ${category}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()="${category}"]`, { note: `Pick ${category}` });
  await app.sleep(1);
  await app.assertValue('#taxxCategory', category);
  // live 21-Dec-2026: a changed Tax Category opens 'Applicable From' (Effective From = today) - OK keeps today
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window[contains(.,"Applicable From")]//button[normalize-space()="OK" or normalize-space()="Ok"]',
    { optional: true, insideModal: true, note: "'Applicable From': OK (effective from today)" });
  await app.sleep(1);
  await app.click('xpath=//button[contains(normalize-space(.),"Save") or contains(normalize-space(.),"Update")] >> visible=true', { note: 'Save the item' });
  await app.sleep(2);
  // any question after the save of a modified item: an opening-stock question is answered No, a confirm Yes
  for (let q = 0; q < 3; q++) {
    const top = app.page.locator('ngb-modal-window').last();
    if (!(await top.isVisible().catch(() => false))) break;
    const text = ((await top.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    if (/opening/i.test(text)) await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnNo" or normalize-space()="No"]', { insideModal: true, note: `No: ${text.slice(0, 80)}` });
    else if (/sure|want to|change|update/i.test(text)) await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: `Yes: ${text.slice(0, 80)}` });
    else break;
    await app.sleep(2);
  }
  await app.sleep(2);
  await home(app);
  // reopened: the category is kept
  await open();
  await app.assertValue('#taxxCategory', category, { note: `${item} saved with Tax Category ${category}` });
  await close();
  return true;
}

/** In an open 'Select Party' window: take `name`, creating it as a Sundry Creditor when it is not in the list. */
export async function pickOrCreateSupplier(app: App, name: string): Promise<void> {
  if (app.pendingFailure) return;
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  const there = await app.page.locator(`xpath=//ngb-modal-window//div[@col-id][${pur.sameText(name)}]`).count().catch(() => 0);
  if (!there) {
    await app.note(`TEST DATA: supplier ${name} is missing in this company: creating it`);
    await createSupplier(app, name);
  }
  await pur.pickParty(app, name);
}

/**
 * Stock of batch `batch` (expiry MMYY, past dates allowed for expired batches) of `item`: bought with one purchase
 * bill of `qty` at rate 50 from `supplier` (created when missing). Called when the item was created now or the batch
 * is not there. The bill number is QA-DATA-<batch> so a person can see what it is.
 */
export async function buyBatch(app: App, opts: { item: string; batch: string; mmyy: string; qty: number; supplier: string }): Promise<void> {
  if (app.pendingFailure) return;
  await app.note(`TEST DATA: buying ${opts.qty} of ${opts.item} batch ${opts.batch} (exp ${opts.mmyy}) from ${opts.supplier}`);
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, opts.supplier);
  await pur.billHeader(app, `QA-DATA-${opts.batch}`.slice(0, 16));
  // Live 15-Dec-2026 (QA Chemist): the grid starts with a Barcode column and the cursor stayed on Invoice Date, so
  // #txt-itemLinkID-0 was not there. Enter moves on (Invoice Date -> Barcode -> Product) until the Product cell or
  // the 'Select Item' list shows.
  // rerun 15-Dec: Enter on the date box (#txtentryNo..) did not move on. Click the Product cell of line 1 instead
  // (col-id itemLinkID), then press Enter / Space there to open 'Select Item'.
  const ready = async () => await app.page.locator('#txt-itemLinkID-0').first().isVisible().catch(() => false)
    || await app.page.getByText('Select Item').first().isVisible().catch(() => false);
  if (!(await ready()) && !app.pendingFailure) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
    await app.sleep(1.5);
    if (!(await ready())) { await app.press('Enter', { note: 'Enter on the Product cell' }); await app.sleep(1.5); }
  }
  await pur.pickItem(app, opts.item);
  await pur.newBatch(app, opts.batch);
  await pur.expiry(app, opts.mmyy, 'Enter');
  // an expired date may be questioned: go on with it
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Expired batch: Yes (when asked)' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
  await pur.cell(app, 'quantity', opts.qty);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  if (await app.page.getByText('Batch Details').first().isVisible().catch(() => false)) {
    await app.fill('#txtmrp', '80', { insideModal: true, optional: true, note: 'MRP 80' });
    await app.fill('#txtratea', '70', { insideModal: true, optional: true, note: 'Sale rate A 70' });
    for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Close the batch window' });
  }
  await app.sleep(1.5);
  const toasts: string[] = [];
  const onToast = async () => {
    const t = await app.page.locator('.toast-message, .toast-title, [class*="toast"]').allInnerTexts().catch(() => []);
    for (const x of t) if (x.trim() && !toasts.includes(x.trim())) toasts.push(x.trim());
  };
  await pur.savePurchaseBill(app);
  await onToast();
  await app.note(`TEST DATA: purchase of ${opts.batch} saved (${toasts.join(' | ') || 'no message read'})`);
  await pur.leaveBill(app);
}

/** Batch item of the purchase cases: QA_BATCH_ITEM with an expired batch QA_B_EXP in stock (TC_CHEM_052/145/146). */
/** Stock of `item` from the Item List row (a column whose col-id or heading says stock); null when not read. */
export async function itemStock(app: App, item: string): Promise<number | null> {
  if (app.pendingFailure) return null;
  await home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  const v = await app.page.evaluate((name) => {
    const heads = [...document.querySelectorAll('.ag-header-cell')] as HTMLElement[];
    const col = heads.find((h) => /stock/i.test(h.getAttribute('col-id') || '') || /stock/i.test(h.innerText || ''));
    if (!col) return null;
    const id = col.getAttribute('col-id');
    const row = ([...document.querySelectorAll('.ag-row')] as HTMLElement[]).find((r) => (r.innerText || '').includes(name));
    const cell = row?.querySelector(`[col-id="${id}"]`) as HTMLElement | null;
    return cell ? (cell.innerText || '').trim() : null;
  }, item).catch(() => null);
  const n = v === null ? null : Number(v.replace(/[^\d.-]/g, '') || '0');
  await app.note(`TEST DATA: ${item} stock in the Item List: ${v === null ? '(no stock column read)' : n}`);
  await home(app);
  return n;
}

export async function ensureBatchItem(app: App, supplier = 'QA_SUPPLIER'): Promise<void> {
  const created = await ensureItem(app, 'QA_BATCH_ITEM');
  // Live 15-Dec-2026: an item made by an earlier run whose purchase failed has no stock: buy the batch then too
  const stock = created ? 0 : await itemStock(app, 'QA_BATCH_ITEM');
  if (created || (stock !== null && stock <= 0)) {
    // rerun 15-Dec: a past expiry (01/2026) was not taken in the purchase (focus stayed on Exp. Date): stock batch with
    // a future expiry; the expired cases make their own expired line
    await buyBatch(app, { item: 'QA_BATCH_ITEM', batch: 'QA_B_STK', mmyy: '1228', qty: 20, supplier });
    await home(app);
  }
}

/** A GSTIN with a correct check character: state code (2 digits) + PAN (10) + '1Z' + check (MargBooks validates it). */
export function gstin(state: string, pan = 'AAACQ5555R'): string {
  const cs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const body = `${state.padStart(2, '0').slice(0, 2)}${pan}1Z`;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const p = cs.indexOf(body[i]) * (i % 2 ? 2 : 1);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return body + cs[(36 - (sum % 36)) % 36];
}

async function openLedgerEdit(app: App, name: string): Promise<boolean> {
  await pur.openLedgerList(app, name);
  const row = `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
  if (!(await app.page.locator(row).count())) return false;
  await app.click(row, { note: `Ledger ${name}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  // Live 15-Dec-2026: a party opens as 'Modify Party' (GST/Tax Details tab with 'Ledger Type'), not 'GST Applicable'
  await app.waitText('Modify Party');
  await app.sleep(2);
  return true;
}

const LEDGER_TYPE = 'xpath=//*[normalize-space(text())="Ledger Type"]/following::select[1]';
const STATE_CODES: Record<string, string> = {
  'jammu and kashmir': '01', 'himachal pradesh': '02', 'punjab': '03', 'chandigarh': '04', 'uttarakhand': '05',
  'haryana': '06', 'delhi': '07', 'rajasthan': '08', 'uttar pradesh': '09', 'bihar': '10', 'assam': '18',
  'west bengal': '19', 'jharkhand': '20', 'odisha': '21', 'chhattisgarh': '22', 'madhya pradesh': '23',
  'gujarat': '24', 'maharashtra': '27', 'karnataka': '29', 'goa': '30', 'kerala': '32', 'tamil nadu': '33',
  'telangana': '36', 'andhra pradesh': '37',
};

/** Ledger Type shown on the open party form (e.g. 'Unregistered'); '' when there is no such box. */
async function ledgerType(app: App): Promise<string> {
  return app.page.locator(LEDGER_TYPE).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  }).catch(() => '');
}

async function leaveLedgerEdit(app: App): Promise<void> {
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/**
 * Supplier `name` is a REGISTERED dealer (has a GSTIN), so GST is charged on its purchases. Live 15-Dec-2026: the
 * QA_Supplier_Reg made by createSupplier had no GSTIN, MargBooks treated it as un-registered ('Supplier In
 * Un-Registered') and the 12% GST of the purchase cases was 0. The state code is taken from the registered `ref`
 * supplier of the same company (same state as the company: CGST + SGST).
 */
export async function ensureSupplierGstin(app: App, name = 'QA_Supplier_Reg', _ref = 'QA_Supplier', pan = 'AAACQ5555R'): Promise<void> {
  if (app.pendingFailure) return;
  if (!(await openLedgerEdit(app, name))) { await home(app); return; }
  const type = await ledgerType(app);
  const now = (await app.page.locator('#txtGSTNo').first().inputValue().catch(() => '')).trim();
  if (now && !/unreg/i.test(type)) {
    await app.note(`TEST DATA: ${name} is ${type || 'registered'} with GSTIN ${now}`);
    await leaveLedgerEdit(app); await home(app); return;
  }
  // the party's own State gives the GSTIN state code (same state as the company: CGST + SGST)
  const stateName = (await app.page.locator('xpath=//*[normalize-space(text())="State"]/following::input[1]').first().inputValue().catch(() => '')).trim();
  const state = STATE_CODES[stateName.toLowerCase()] || '09';
  const g = gstin(state, pan);
  await app.note(`TEST DATA: ${name} is '${type || '?'}' without a GSTIN: making it Registered with the test GSTIN ${g} (State ${stateName || '?'})`);
  // Ledger Type -> the registered option (Regular / Registered), then the GSTIN box shows
  const opt = await app.page.locator(LEDGER_TYPE).first().evaluate((e) =>
    [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => /^(regular|registered)/i.test(t)) || '').catch(() => '');
  await app.note(`Ledger Type options pick: '${opt || '(none found)'}'`);
  if (opt) await app.select(LEDGER_TYPE, opt, { note: `Ledger Type = ${opt}` });
  await app.sleep(1.5);
  await app.click('#txtGSTNo', { note: 'GSTIN box' });
  await app.press('Control+a');
  await app.fill('#txtGSTNo', g, { note: `GSTIN ${g}` });
  await app.press('Tab', { target: '#txtGSTNo' });
  await app.sleep(1.5);
  await app.screenshot('test_data_supplier_gstin');
  await app.press('F10', { note: 'F10 Update the party' });
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await home(app);
  // read back
  if (await openLedgerEdit(app, name)) {
    await app.assertValue('#txtGSTNo', g, { note: `${name} GSTIN saved` });
    await leaveLedgerEdit(app);
  }
  await home(app);
}

/**
 * Item `item` with a SECOND (higher) unit: Unit 1st PCS, Unit-2 `unit2` (default BOX), conversion `conv`
 * (1 BOX = conv PCS); created when it is not in the Item List. Fields as inventory/TC_CPUR_177 and
 * purchase/TC_CPUR_050 createBoxItem (#unit, #secUnit, #txtunitConversion). KB: the second unit is
 * ItemMaster.unit2 + ItemMaster.Conversion; without it the purchase grid's Unit-2 cell (unitFromEnteredValue) takes
 * no entry (live 19-Dec-2026, TC_CPUR_063 run 1: QA_Item_GST12 in QA Billing General, no editor opened).
 * Returns 'there' / 'created', or 'no-unit2' when Create Item shows no Unit-2 box (#secUnit) in this company: the
 * company setting that shows it is one-way, so it is NOT switched on here; the caller reports BLOCKED.
 */
export async function ensureUnit2Item(app: App, item: string, conv = 10, unit2 = 'BOX', company = 'Others'): Promise<'there' | 'created' | 'no-unit2'> {
  if (app.pendingFailure) return 'there';
  await home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  if (await app.page.locator(itemRow(item)).count()) {
    await app.note(`TEST DATA: two-unit item ${item} is there`);
    // read its units back (TC_CPUR_063 live 21-Dec-2026: BOX 2 gave 'Quantity Should Be Greater Than 0!' - is the
    // conversion still 1 BOX = conv PCS?)
    await app.click(`${itemRow(item)}//div[@col-id="Product"]`, { optional: true, note: `Row ${item}` });
    await app.click(`${itemRow(item)}//button[starts-with(@id,"Grideditbtn")]`, { optional: true, note: `Edit (F3) ${item}` });
    if (await app.page.getByText('Modify Item').first().isVisible({ timeout: 8000 }).catch(() => false)) {
      await app.sleep(2);
      const v = async (sel: string) => (await app.page.locator(sel).first().inputValue({ timeout: 3000 }).catch(() => '?')).trim();
      await app.note(`TEST DATA: ${item} units: Unit-1 ${await v('#unit')}, Unit-2 ${await v('#secUnit')}, conversion ${await v('#txtunitConversion')}`);
      await app.press('Escape', { note: 'Esc: close Modify Item' });
      await app.sleep(1);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving' });
    }
    await home(app);
    return 'there';
  }
  await app.note(`TEST DATA: two-unit item ${item} is missing in this company: creating it (PCS / ${unit2} ${conv})`);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  if (!(await app.page.locator('#secUnit').first().isVisible().catch(() => false))) {
    await app.note('TEST DATA: Create Item has no Unit-2 box (#secUnit) in this company');
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave Create Item without saving' });
    await home(app);
    return 'no-unit2';
  }
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.fill('#unit', 'PCS', { note: 'Unit 1st PCS' });
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#secUnit', { note: 'Unit-2' });
  await app.fill('#secUnit', unit2, { note: `Unit-2 ${unit2}` });
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  await app.fill('#txtunitConversion', String(conv), { note: `Conversion ${conv} (1 ${unit2} = ${conv} PCS)` });
  await app.assertValue('#unit', 'PCS');
  await app.assertValue('#secUnit', unit2);
  await app.assertValue('#txtunitConversion', String(conv));
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.click('#taxxCategory', { note: 'Tax Category' });
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', company, { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${company}"]`, { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', company);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await home(app);
  return 'created';
}
