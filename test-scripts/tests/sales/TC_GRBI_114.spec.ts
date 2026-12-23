// TC_GRBI_114: Default Qty stored default is 0 for Supermarket/Billing; scan still adds the item   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Run in QA Grocery, then repeated in QA Billing General (the sheet's precondition).
// Test data the script makes itself, per company: a NEW item (QA_Item_GRBI_114_<time>, PCS, Sale Rate 20, no item /
// category / agency default qty, no opening stock) with a NEW 8-digit barcode (4 + clock digits).
// Settings: Barcode Required = Master wise (put back by the fixture). Default Qty (4097) is only read, never changed.
// Expected (sheet): the item is added (no 'Not Available' alert); Qty recorded - expected 1, or the cursor waits on Qty
// (a blank Qty is the old bug MBC-4254); a row with Qty 0 must not be saved without a warning.
// QUESTION: the sheet marks the behaviour with a stored Default Qty 0 UNVERIFIED; the spec accepts exactly the two
//   outcomes the sheet names (Qty 1, or Qty 0 with the cursor on the Qty cell) and nothing else.
// Destructive: creates one item per company; no bill is saved (a Qty 0 save must be refused - if the app saves it, the
//   test fails and that bill stays in the QA company).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';
import * as cr from '../../lib/controlRoom';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Proven live: the barcode cell of the sale grid (tmp_barcode / #txt-tmp_barcode-<row>, 'Barcode Not Available',
// 'Total : 0 Product') in QA Billing General (TC_GRBI_129, passed 20-Nov-2026); the grid columns quantity /
// DisplayAmount, DisplayAmount = qty x rate before tax (TC_COTH_186: 3 x 47 = 141.00 on a 5% item); Create Item as
// lib/testData.ensureItem (TC_CMAS_063, passed 15-Dec-2026); os.home / os.pickParty (FE_OS_*).
const COMPANY = 'QA Billing General';
const LAST = 'xpath=(//ngb-modal-window)[last()]';
// TODO live: control names from the code (createForm 'Barcode', 'Decimal', 'DefaultSaleQuantity'; backend/knowledge/inventory.yaml)
const BARCODE_BOX = '#txtBarcode';
const DECIMAL_BOX = 'xpath=(//select[@formcontrolname="Decimal" or @id="deciaml"])[1]';
const SALE_QTY_BOX = 'xpath=(//input[@formcontrolname="DefaultSaleQuantity" or @id="txtDefaultSaleQuantity"])[1]';

/** `prefix` + the clock's last digits, `len` characters: a barcode no earlier run used. */
function freshBarcode(prefix: string, len: number): string {
  return (prefix + String(Date.now()).slice(-(len - prefix.length))).slice(0, len);
}

interface ItemSpec { name: string; barcode: string; decimal: 'Yes' | 'No'; rate: number; saleQty?: number; category?: string; agency?: string }

/** Master > Item > Create (Alt+I, F2): Unit PCS, Unit in Decimal, the first HSN and tax category, Company (agency),
 *  Category, Barcode, M.R.P = Sale Rate = rate, Default Sale Qty; saved without opening stock. */
async function createItem(app: App, it: ItemSpec): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', it.name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', it.name, { note: `Product ${it.name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.select(DECIMAL_BOX, it.decimal, { note: `Unit in Decimal = ${it.decimal}` });
  await app.assertValue(DECIMAL_BOX, it.decimal);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category (the asserted Amount is before tax)' });
  await app.sleep(1.5);
  const agency = it.agency ?? 'Others';
  await app.click('#txtcompName', { note: 'Company (agency)' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', agency, { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${agency}"]`, { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', agency);
  if (it.category) {
    // TODO live: the Category lookup of Create Item (autocompletecategory, id 'category'): typed name + Enter
    await app.click('#category', { note: 'Category' });
    await app.fill('#category', it.category, { note: `Category ${it.category}` });
    await app.sleep(2);
    await app.press('Enter', { target: '#category' });
    await app.sleep(1.5);
    await app.assertValue('#category', it.category);
  }
  await app.click(BARCODE_BOX, { note: 'Barcode (shown with Barcode Required = Master wise)' });
  await app.press('Control+a', { target: BARCODE_BOX });
  await app.fill(BARCODE_BOX, it.barcode, { note: `Barcode ${it.barcode}` });
  await app.assertValue(BARCODE_BOX, it.barcode);
  await app.fill('#txtmrp', it.rate, { optional: true, note: `M.R.P ${it.rate} (a sale rate above M.R.P is refused)` });
  await app.fill('#txtratea', it.rate, { note: `Sale Rate ${it.rate}` });
  if (it.saleQty !== undefined) {
    await app.press('Control+a', { target: SALE_QTY_BOX });
    await app.fill(SALE_QTY_BOX, it.saleQty, { note: `Default Sale Qty ${it.saleQty}` });
  }
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Sale > Bill > Alt+N; the party stays Cash Account (picked when the bill asks for a party). */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill: new bill (Alt+N)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  if (!app.failed && (await app.page.locator('ngb-modal-window:visible', { hasText: 'Select Party' }).count())) {
    await os.pickParty(app, 'Cash Account');
  }
}

/** Type `code` in the Barcode cell of grid row `row` (0 = first) and press Enter, as a scanner does. */
async function scan(app: App, row: number, code: string): Promise<void> {
  const box = `#txt-tmp_barcode-${row}`;
  await app.click(`xpath=//div[@row-index="${row}"]//div[@col-id="tmp_barcode"]`, { note: `Barcode cell of row ${row + 1}` });
  await app.sleep(1.5);
  for (const ch of code) await app.press(ch, { target: box });
  await app.assertValue(box, code);
  await app.press('Enter', { target: box, note: `Scan ${code}` });
  await app.sleep(2.5);
}

/** Text of a cell of the sale grid ('' when the test already failed or the cell is not there). */
async function cell(app: App, row: number, col: string): Promise<string> {
  if (app.failed) return '';
  return (await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText({ timeout: 5000 }).catch(() => '')).trim();
}

/** 'Total : N Product' of the open bill (-1 when not shown). */
async function products(app: App): Promise<number> {
  const t = await app.page.locator('body').innerText().catch(() => '');
  const m = /Total\s*:\s*(\d+)\s*Product/i.exec(t);
  return m ? Number(m[1]) : -1;
}

/** Text of the open windows (alerts), '' when none. */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}
// ------------------------------------------------------------------ Control Room > POS? > Configure > Default Qty (4097)
// POS? itself is never changed (it is one-way, and No in every QA company); only its Configure window is used.
// TODO live: the POS? Configuration window was never opened by a passed test; 'Default Qty' is a number box (the
// library's setSetting changes only drop-downs and tick boxes, so it is typed here and put back by this spec).
const POS_CONFIGURE = `xpath=(//div[contains(@class,'row')][./div[normalize-space()='POS?']]//button[normalize-space()='Configure'])[1]`;
const DEF_QTY_BOX = `xpath=(//ngb-modal-window//*[normalize-space(text())="Default Qty"]/following::input[1])[1]`;

/** Reads Control Room > POS? > Configure > Default Qty; when `want` is given and differs, types it and saves.
 *  Returns the value it had. Leaves the Control Room without saving anything else. */
async function posDefaultQty(app: App, want?: number): Promise<string> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'POS?').catch((e) => app.note(`Control Room search box: ${String(e).slice(0, 120)}`));
  await app.click(POS_CONFIGURE, { note: "Configure next to 'POS?' (POS? itself is not changed)" });
  await app.waitText('Pick item from barcode');
  await app.sleep(1.5);
  const was = app.failed ? '' : (await app.page.locator(DEF_QTY_BOX).inputValue({ timeout: 8000 }).catch(() => '')).trim();
  await app.note(`POS? > Default Qty is ${JSON.stringify(was)}`);
  if (want !== undefined && os.num(was) !== want) {
    await app.press('Control+a', { target: DEF_QTY_BOX });
    await app.fill(DEF_QTY_BOX, want, { note: `Default Qty = ${want}` });
    await app.assertValue(DEF_QTY_BOX, String(want));
    await app.click(`${LAST}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save (POS? Configuration)' });
    await app.sleep(2);
    await app.click(crUi.OK_BTN, { optional: true, insideModal: true, note: 'OK, if asked' });
  }
  await app.press('Escape', { optional: true, note: 'Close the window / the Control Room' });
  await app.sleep(1.5);
  await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Control Room: Don't Save (POS? stays as it was)" });
  await app.sleep(1.5);
  await os.home(app);
  return was;
}

/** Is the keyboard cursor in a Qty cell of the grid? */
async function cursorOnQty(app: App): Promise<boolean> {
  return app.page.evaluate(() => /^txt-(quantity|unitToEnteredValue)-\d+$/.test(document.activeElement?.id ?? '')).catch(() => false);
}

async function onePass(app: App, company: string, tag: string): Promise<void> {
  const item = os.freshName(`QA_Item_GRBI_114${tag}`);
  const bc = freshBarcode('4', 8);
  let storedQty = '';
  let barcodeWas = '';
  await test.step(`[${company}] Preconditions: company, item with barcode, no item/category/agency default qty`, async () => {
    await app.useCompany(company);
    if (!app.failed) barcodeWas = (await cr.readSetting(app.page, 'Barcode Required')).value;
    await app.ensureSetting('Barcode Required = Master wise', { note: 'the sale bill shows a Barcode column' });
    await createItem(app, { name: item, barcode: bc, decimal: 'No', rate: 20 });
  });

  await test.step(`[${company}] 1. Open Dashboard > Settings icon > Control Room > Configure, search 'POS?' > Configure and note the Default Qty value (do not change it)`, async () => {
    storedQty = await posDefaultQty(app);
  });

  await test.step(`[${company}] 2-3. Open Sale > Bill and click Create (new sale bill); In Party select Cash (or any debtor) and press Enter until the cursor is in the item / barcode cell`, async () => {
    await newBill(app);
  });

  await test.step(`[${company}] 4. Scan the item's barcode and press Enter (${bc})`, async () => {
    await scan(app, 0, bc);
  });

  let qty = -1;
  await test.step(`[${company}] 5. Note the Qty placed in the row and where the cursor stops`, async () => {
    if (app.failed) return;
    await app.screenshot(`TC_GRBI_114_${tag}`);
    const qtyText = (await cell(app, 0, 'quantity')) || (await cell(app, 0, 'unitToEnteredValue'));
    const onQty = await cursorOnQty(app);
    await app.note(`Default Qty stored ${JSON.stringify(storedQty)}; Qty placed ${JSON.stringify(qtyText)}; cursor on Qty: ${onQty}`);
    expect(await windows(app), "The item is added (no 'Not Available' alert)").not.toMatch(/Not Available/i);
    expect(await products(app), 'The item is added as a row').toBe(1);
    expect(await cell(app, 0, 'itemLinkID'), 'the row is the scanned item').toContain(item);
    expect(qtyText, 'Qty is not blank (old bug MBC-4254)').not.toBe('');
    qty = os.num(qtyText);
    expect(qty === 1 || (qty === 0 && onQty), `Qty is 1, or the cursor waits on Qty (Qty ${qty}, cursor on Qty ${onQty})`).toBe(true);
  });

  await test.step(`[${company}] 6. If Qty is 0, press F10 / End to save and note the message`, async () => {
    if (app.failed || qty !== 0) return;
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 save with Qty 0' });
    await app.sleep(3);
    const said = `${await toasts()} ${await windows(app)}`;
    await app.note(`F10 with Qty 0: ${said}`);
    await app.screenshot(`TC_GRBI_114_${tag}_qty0`);
    expect(said, 'A row with Qty 0 must not be saved').not.toMatch(/Saved Successfully/i);
    expect(said.trim(), 'A row with Qty 0 is not saved without a warning').not.toBe('');
  });

  await test.step(`[${company}] 7. Discard the bill`, async () => {
    await os.home(app);
    // put back in THIS company now (the fixture keeps one original per setting label, and the test uses two companies)
    if (barcodeWas && barcodeWas !== 'Master wise') await app.setSetting(`Barcode Required = ${barcodeWas}`);
  });
}

test('Default Qty stored default is 0 for Supermarket/Billing; scan still adds the item',
  { tag: ['@TC_GRBI_114', '@p3', '@sales', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_114', createsData: true });
  try {
    await onePass(app, 'QA Grocery', 'G');
    await test.step('Repeat in QA Billing General', async () => {
      await onePass(app, COMPANY, 'B');
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
