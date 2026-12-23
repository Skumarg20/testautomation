// TC_GRBI_399: Same item added twice in grocery sale bill (Item merge in sale not defined for 17 / 3)   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used QA_Item_GST5 without knowing its barcode and did no barcode scan.
// Test data the script makes itself: a NEW item per run in each company (QA_Item_GRBI_399_<time>, PCS, M.R.P = Sale Rate
// 30) with a NEW 7-digit barcode (7 + clock digits) instead of QA_Item_GST5 (whose barcode is not known); customer
// QA_Party_Debtor (created when missing). No bill is saved.
// Settings: 'Indicate if Item Repeated in Bill' and 'Item merge in sale' are only READ (the sheet: at default). Barcode
// Required = Master wise is set on the Control Room screen when it is not (the bill needs its Barcode cell; the item
// master its Barcode box) and put back by this spec in each company.
// QUESTION: the sheet expects a repeated barcode scan to MERGE into the existing line, while 'Item merge in sale' is No in
// these companies (live Billing) and TC_GRBI_112 expects two rows with merge = No. The sheet's merge is asserted.
// Data notes: companies QA Grocery and QA Billing General (GST unregistered).
// Destructive: creates one item per company (deleted at the end); the barcode setting is put back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';

const COMPANIES = ['QA Grocery', 'QA Billing General'];
const BARCODE_CSS = 'select#ddl474';
// TODO live: the Barcode box of Create Item (TC_GRBI_112 / TC_GRBI_104 use #txtBarcode, not run yet)
const BARCODE_BOX = '#txtBarcode';

// ------------------------------------------------------------------ local steps of this spec (no lib file is changed)
// Proven live: Alt+N -> 'Select Party' -> QA_Party_Debtor -> Enter, the 'Closing Qty.' M.R.P lot window (Enter takes
// the lot), #txt-quantity-<row>, div.bill-value-text (TC_GRBI_086, QA GST Grocery, verified 19-Nov-2026); Select Item
// search input#searchItems + click on the row (lib/outstandingSteps.itemLine, FE_OS_*); Create Item fields as
// lib/testData.ensureItem (TC_CMAS_063, passed 15-Dec-2026); grid columns quantity / DisplayAmount (TC_COTH_186).
// TODO live: the item-master scheme boxes #txtFree (deal qty) / #txtScheme (free qty) come from the old AI scripts
// (never run); the Free cell col-id 'free' / #txt-free-<row> from the purchase grid (lib/purchaseSteps.cell).
const M = 'ngb-modal-window';
const PARTY = 'QA_Party_Debtor';
const DEAL_BOX = '#txtFree';
const SCHEME_FREE_BOX = '#txtScheme';
const DECIMAL_BOX = 'xpath=(//select[@formcontrolname="Decimal" or @id="deciaml"])[1]';
const FREE_HEAD = 'xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Free"]';

interface ItemSpec { name: string; rate: number; decimal: 'Yes' | 'No'; deal?: number; free?: number }

/** Wait until `ok()` is true (every 250 ms, at most `ms`). */
async function until(app: App, ok: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (app.failed) return false;
    if (await ok()) return true;
    await app.page.waitForTimeout(250);
  }
  return ok();
}

/** Text of the open windows ('' when none). */
async function windows(app: App): Promise<string> {
  return (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ');
}

/** Master > Item > Create (Alt+I, F2): Unit PCS, Unit in Decimal, the first HSN and tax category, Company Others,
 *  M.R.P = Sale Rate = rate, item-master scheme deal + free; saved without opening stock. */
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
  await app.press('Enter', { note: 'Take a tax category (the QA company is GST unregistered: no tax on the bill)' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company (agency)' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.fill('#txtmrp', it.rate, { optional: true, note: `M.R.P ${it.rate} (a sale rate above M.R.P is refused)` });
  await app.fill('#txtratea', it.rate, { note: `Sale Rate ${it.rate}` });
  if (it.deal !== undefined) {
    await app.fill(DEAL_BOX, it.deal, { note: `Item-master scheme: deal ${it.deal}` });
    await app.assertValue(DEAL_BOX, String(it.deal));
  }
  if (it.free !== undefined) {
    await app.fill(SCHEME_FREE_BOX, it.free, { note: `Item-master scheme: + ${it.free} free` });
    await app.assertValue(SCHEME_FREE_BOX, String(it.free));
  }
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Clean-up: delete the item this run made (every step optional: an item already gone is fine). */
async function deleteItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', name, { optional: true, note: `Search ${name}` });
  await app.sleep(3);
  const row = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]`;
  await app.click(row, { optional: true, note: `Row ${name}` });
  await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Delete' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Yes, delete' });
  await app.sleep(2);
  await os.home(app);
}

/** Sale > Bill > Create (Alt+N); 'Set Transaction Preferences' closed when shown; party QA_Party_Debtor (created
 *  as a Bill-By-Bill debtor when the company has none). */
async function newBill(app: App, party = PARTY): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await until(app, async () => /Select Party|Set Transaction Preferences/.test(await windows(app)), 15000);
  if (/Set Transaction Preferences/.test(await windows(app))) {
    // TODO live: the popup's own close; Esc is what tests/library/sales.yaml:28 does
    await app.press('Escape', { note: "Close the 'Set Transaction Preferences' popup" });
    await app.sleep(2);
  }
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  const there = app.failed ? 1 : await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`).count();
  if (there) await os.pickParty(app, party);
  else {
    await app.note(`TEST DATA: ${party} is not in this company: creating it`);
    await os.createParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
}

/** Line `row`: Product = `item` (Select Item search + click + Enter); the M.R.P lot is taken (or the M.R.P typed when
 *  the item has no lot yet); Qty = `qty`, Enter. The cursor is then on the next cell (Free when it is shown). */
async function addLine(app: App, row: number, item: string, qty: number, mrp: number): Promise<void> {
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: `Open Select Item on line ${row + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2.5);
  if (await until(app, async () => /Closing Qty\./.test(await windows(app)), 5000)) {
    await app.press('Enter', { note: 'Take the M.R.P lot' });
    await app.sleep(2);
  } else if (!app.failed && (await app.page.locator(`#txt-batchLinkID-${row}:visible`).count())) {
    // TODO live: a new item has no lot yet; the old AI script typed the M.R.P in the M.R.P (batch) cell
    await app.press('Control+a', { target: `#txt-batchLinkID-${row}` });
    for (const ch of String(mrp)) await app.press(ch, { target: `#txt-batchLinkID-${row}` });
    await app.press('Enter', { target: `#txt-batchLinkID-${row}`, note: `M.R.P ${mrp}` });
    await app.sleep(2);
  }
  await app.assertVisible(`xpath=//div[@row-index="${row}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line ${row + 1} is ${item}` });
  if (!app.failed && !(await app.page.locator(`#txt-quantity-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="quantity"])[1]`, { note: `Qty cell of line ${row + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: `#txt-quantity-${row}` });
  await app.fill(`#txt-quantity-${row}`, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: `#txt-quantity-${row}`, note: 'Enter (towards Free / Rate)' });
  await app.sleep(2.5);
}

/** Text of a cell of the sale grid ('' when the test already failed or the cell is not there). */
async function cell(app: App, row: number, col: string): Promise<string> {
  if (app.failed) return '';
  return (await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText({ timeout: 5000 }).catch(() => '')).trim();
}

/** Free of line `row` as a number (the Free column must be on the bill: a missing column fails the check). */
async function freeOf(app: App, row: number): Promise<number> {
  expect(await app.page.locator(FREE_HEAD).first().isVisible().catch(() => false), 'the sale grid shows a Free column').toBe(true);
  const t = await cell(app, row, 'free');
  return t === '' ? 0 : os.num(t);
}

/** Line amount (the grid's '₹ Amount' column, col-id DisplayAmount). */
async function amountOf(app: App, row: number): Promise<number> {
  const t = await cell(app, row, 'DisplayAmount');
  expect(t, 'the line shows an Amount').not.toBe('');
  return os.num(t);
}

/** Create Item with a barcode: Unit PCS, first HSN / tax category, Company Others, Barcode, M.R.P = Sale Rate. */
async function createBarcodeItem(app: App, name: string, barcode: string, rate: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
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
  await app.click('#txtcompName', { note: 'Company (agency)' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.click(BARCODE_BOX, { note: 'Barcode (shown with Barcode Required = Master wise)' });
  await app.press('Control+a', { target: BARCODE_BOX });
  await app.fill(BARCODE_BOX, barcode, { note: `Barcode ${barcode}` });
  await app.assertValue(BARCODE_BOX, barcode);
  await app.fill('#txtmrp', rate, { optional: true, note: `M.R.P ${rate}` });
  await app.fill('#txtratea', rate, { note: `Sale Rate ${rate}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Type `code` in the Barcode cell of grid row `row` and press Enter, as a scanner does (TC_GRBI_129 cell ids). */
async function scan(app: App, row: number, code: string): Promise<void> {
  const box = `#txt-tmp_barcode-${row}`;
  await app.click(`xpath=//div[@row-index="${row}"]//div[@col-id="tmp_barcode"]`, { note: `Barcode cell of row ${row + 1}` });
  await app.sleep(1.5);
  for (const ch of code) await app.press(ch, { target: box });
  await app.press('Enter', { target: box, note: `Scan ${code}` });
  await app.sleep(2.5);
}

/** The item lines of the open bill: [Qty of each line whose Product is `item`]. */
async function linesOf(app: App, item: string): Promise<number[]> {
  if (app.failed) return [];
  const qty: number[] = [];
  for (let r = 0; r < 8; r++) {
    const name = await app.page.locator(`xpath=(//div[@row-index="${r}"]//div[@col-id="itemLinkID"])[1]`).innerText({ timeout: 1500 }).catch(() => '');
    if (name.includes(item)) qty.push(os.num(await cell(app, r, 'quantity')));
  }
  await app.note(`lines of ${item}: ${JSON.stringify(qty)}`);
  return qty;
}

test('Same item added twice in grocery sale bill (Item merge in sale not defined for 17 / 3)',
  { tag: ['@TC_GRBI_399', '@p2', '@sales', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_399', createsData: true });
  const item = os.freshName('QA_Item_GRBI_399');
  const barcode = '7' + String(Date.now()).slice(-6);
  const RATE = 30;
  const barcodeWas: Record<string, string> = {};
  const made: string[] = [];
  try {
    for (const [k, company] of COMPANIES.entries()) {
      const pre = k === 0 ? '' : '10. Repeat in QA Billing General: ';
      let indicate = '';
      await test.step(k === 0 ? '1. Log in and open the QA Grocery company' : `${pre}open QA Billing General`, async () => {
        await app.useCompany(company, k === 0 ? {} : { noBaseline: true });
        if (!app.failed) barcodeWas[company] = await crUi.screenSet(app, BARCODE_CSS, 'Master wise', 'Barcode Required');
        await createBarcodeItem(app, item, barcode, RATE);
        if (!app.failed) made.push(company);
      });

      await test.step(`${pre}2-3. Open Sale > Bill and click Create; click the Settings icon > Advance Setting and read 'Indicate if Item Repeated in Bill' and 'Item merge in sale'; press Esc; In Party Name pick QA_Party_Debtor`, async () => {
        await newBill(app);
        if (app.failed) return;
        indicate = await crUi.readFormSetting(app.page, 'Indicate if Item Repeated in Bill');
        const merge = await crUi.readFormSetting(app.page, 'Item merge in sale');
        await app.note(`${company}: Indicate if Item Repeated in Bill = ${indicate}; Item merge in sale = ${merge}`);
      });

      await test.step(`${pre}4. Type QA_Item_GST5 in the Product cell, Qty 1, press Enter (here ${item})`, async () => {
        await addLine(app, 0, item, 1, RATE);
        await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: Enter to the next line' });
        await app.sleep(1.5);
      });

      let said = '';
      await test.step(`${pre}5. Type QA_Item_GST5 again on the next line, Qty 1, press Enter`, async () => {
        await addLine(app, 1, item, 1, RATE);
        said = await windows(app);
        await app.press('Enter', { target: '#txt-salePurchaseRate-1', optional: true, note: 'Rate: Enter to the next line' });
        await app.sleep(1.5);
        said += ' ' + (await windows(app));
      });

      await test.step(`${pre}6. Count the lines and read the quantity on each`, async () => {
        if (app.failed) return;
        await app.screenshot(`TC_GRBI_399_by_name_${k + 1}`);
        const lines = await linesOf(app, item);
        if (/Ask Forcefully|Follow Strictly/i.test(indicate)) {
          // QUESTION: the sheet's 'Follow Strictly' is offered as 'Ask Forcefully' in the Control Room list
          expect(lines, "with 'Follow Strictly' further billing is stopped: the item stays on one line").toEqual([1]);
        } else {
          expect(lines, 'Entry by name: a second line is added for the same item (each Qty 1)').toEqual([1, 1]);
          // QUESTION: the words of the repeat indication are not in the sheet; 'repeat' is looked for
          if (/^Indicate$/i.test(indicate)) expect(said, "with 'Indicate' a repeat indication shows").toMatch(/repeat/i);
        }
        expect(said, 'No error message').not.toMatch(/error/i);
      });

      await test.step(`${pre}7. Scan / type the item barcode in the Barcode cell twice (here ${barcode})`, async () => {
        if (!app.failed && (await windows(app))) await app.press('Escape', { note: 'Close the indication window' });
        const next = app.failed ? 2 : (await linesOf(app, item)).length;
        await scan(app, next, barcode);
        await scan(app, next, barcode);
      });

      await test.step(`${pre}8. Count the lines and quantities again`, async () => {
        if (app.failed) return;
        await app.screenshot(`TC_GRBI_399_scan_${k + 1}`);
        const lines = await linesOf(app, item);
        const before = /Ask Forcefully|Follow Strictly/i.test(indicate) ? 1 : 2;
        expect(lines.length, 'Repeated barcode scan: no new line is added (record if a new line is added instead)').toBe(before);
        expect(lines.reduce((s, q) => s + q, 0), 'Repeated barcode scan: the quantity of the existing line goes up by the 2 scans (merge)').toBe(before + 2);
        expect(await windows(app), 'No error message').not.toMatch(/error/i);
      });

      await test.step(`${pre}9. Press Esc and discard the bill`, async () => {
        await os.home(app);
      });
    }
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      for (const company of [...COMPANIES].reverse()) {
        if (!made.includes(company) && barcodeWas[company] === undefined) continue;
        await app.useCompany(company, { noBaseline: true });
        await deleteItem(app, item);
        if (barcodeWas[company] && barcodeWas[company] !== 'Master wise') {
          await crUi.screenSet(app, BARCODE_CSS, barcodeWas[company], 'Barcode Required')
            .catch((e) => app.note(`${company}: Barcode Required put back failed: ${String(e).slice(0, 160)}`));
        }
      }
    });
  }
});
