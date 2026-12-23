// TC_GRBI_392: Item discount column is hidden in grocery sale bill by default and appears when 'Ask Item Discount on Billing' = Yes   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data: item QA_Item_GST12 (lib/testData.ensureItem creates it when the company has none) and customer
// QA_Party_Debtor (created when missing). No bill is saved.
// Settings: Control Room 'Ask Bill Discount & Item Discount on Sale Billing' > Configure > 'Item Discount': unticked at the
// start (the precondition, set with the library), ticked in steps 7-9, unticked again in step 12; the fixture also puts it
// back as found.
// Data notes: company QA Grocery (GST unregistered: the line Amount is qty x rate less the item discount).
// Destructive: changes setting 208 in the QA company only and puts it back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';

const COMPANY = 'QA Grocery';
const ITEM = 'QA_Item_GST12';
// TODO live: the Configure window's row and tick labels as careportal:308988 names them
const ITEM_DISC = 'Ask Bill Discount & Item Discount on Sale Billing > Item Discount';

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

/** id of the focused element ('' when none). */
async function focusedId(app: App): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');
}

/** Tab along line 1 from where the cursor is, at most `max` times or until the cursor leaves the line; returns the ids
 *  the cursor stood on. Stops early when `stopAt` matches. */
async function tabAlong(app: App, max: number, stopAt?: RegExp): Promise<string[]> {
  const ids: string[] = [await focusedId(app)];
  for (let i = 0; i < max && !app.failed; i++) {
    if (stopAt && stopAt.test(ids[ids.length - 1])) break;
    await app.press('Tab', { note: 'Tab along the line' });
    await app.sleep(1);
    ids.push(await focusedId(app));
    if (!/-0$/.test(ids[ids.length - 1])) break;          // left line 1
  }
  await app.note(`cursor path: ${ids.join(' -> ')}`);
  return ids;
}

/** 'Total Item Disc.' under Discount Info (TODO live: the figure next to the label). */
async function totalItemDisc(app: App): Promise<number | null> {
  if (app.failed) return null;
  const v = app.page.locator('xpath=(//*[starts-with(normalize-space(text()),"Total Item Disc")]/following::*[normalize-space()][1])[1]');
  if (!(await v.count())) return null;
  return os.num(await v.innerText({ timeout: 5000 }).catch(() => ''));
}

test("Item discount column is hidden in grocery sale bill by default and appears when 'Ask Item Discount on Billing' = Yes",
  { tag: ['@TC_GRBI_392', '@p2', '@sales', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_392', createsData: true });
  await test.step('1. Log in and open the QA Grocery company', async () => {
    await app.useCompany(COMPANY);
    await app.setSetting(`${ITEM_DISC} = No`, { note: "precondition: 'Item Discount' unticked (grocery default, setting 208 = F)" });
    await ensureItem(app, ITEM);
  });

  await test.step("2-3. Open Sale > Bill and click Create (close the 'Set Transaction Preferences' popup if it shows); In Party Name pick QA_Party_Debtor", async () => {
    await newBill(app);
  });

  await test.step('4. In the Product cell type QA_Item_GST12, press Enter and enter Qty 1', async () => {
    await addLine(app, 0, ITEM, 1, 120);
  });

  await test.step('5. Press Tab along the line and note whether the cursor stops on an item discount (Disc %) cell', async () => {
    const path = await tabAlong(app, 3);
    if (app.failed) return;
    await app.screenshot('TC_GRBI_392_default');
    expect(path.filter((id) => /discount/i.test(id)), 'default: the cursor goes from quantity/rate to the next line without asking a discount').toEqual([]);
  });

  await test.step('6. Press Esc and answer No so the bill is not saved', async () => {
    await os.home(app);
  });

  await test.step("7-9. Click the Settings icon > Control Room > Configure and type 'Discount' in the search box; On 'Ask Bill Discount & Item Discount on Sale Billing' click Configure; Tick 'Item Discount' (leave Item Discount2 blank), press F10 / click Save, then press Esc and choose Yes to save", async () => {
    // the library opens the same Configure window, ticks the box, saves and reads it back (fails on an error)
    await app.setSetting(`${ITEM_DISC} = Yes`);
    await app.assertSetting(`${ITEM_DISC} = Yes`, { note: 'The setting saves without an error' });
  });

  let before = 0;
  await test.step('10. Open Sale > Bill > Create again and add QA_Item_GST12, Qty 1', async () => {
    await newBill(app);
    await addLine(app, 0, ITEM, 1, 120);
    if (!app.failed) before = await amountOf(app, 0);
    await app.note(`line Amount before the item discount: ${before}`);
  });

  await test.step('11. Tab along the line and type 5 in the item discount cell, press Enter', async () => {
    const path = await tabAlong(app, 3, /discount1/i);
    if (!app.failed) expect(path[path.length - 1], 'after ticking Item Discount the line asks the item discount').toMatch(/discount1/i);
    const box = `#${path[path.length - 1] || 'txt-discount1-0'}`;
    await app.press('Control+a', { target: box });
    await app.press('5', { target: box, note: 'Item discount 5' });
    await app.press('Enter', { target: box });
    await app.sleep(2);
    if (app.failed) return;
    await app.screenshot('TC_GRBI_392_item_discount');
    const disc = Math.round(before * 5) / 100;
    expect(await amountOf(app, 0), `5 reduces the line amount by 5% (${before.toFixed(2)} - ${disc.toFixed(2)})`).toBeCloseTo(before - disc, 2);
    const total = await totalItemDisc(app);
    expect(total, "'Total Item Disc.' is shown under Discount Info").not.toBeNull();
    expect(total, `'Total Item Disc.' shows the discount ${disc.toFixed(2)}`).toBeCloseTo(disc, 2);
  });

  await test.step("12. Press Esc and discard the bill; then untick 'Item Discount' in the same Control Room option and save", async () => {
    await os.home(app);
    await app.setSetting(`${ITEM_DISC} = No`);
  });
});
