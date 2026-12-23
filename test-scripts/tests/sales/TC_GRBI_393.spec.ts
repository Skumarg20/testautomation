// TC_GRBI_393: Bill discount is asked in grocery sale bill by default (saleBillDiscount = Yes)   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used QA GST Grocery and changed 'Calculation Type in Sale' (the sheet
// says: do not change any setting).
// Test data: item QA_Item_GST12 (lib/testData.ensureItem creates it when the company has none) and customer
// QA_Party_Debtor (created when missing). No bill is saved; no setting is changed.
// Data notes: company QA Grocery (GST unregistered: goods value = line Amount, no tax). The Bill Disc. % box is the one
// proven live in TC_GRBI_086 (label 'Bill Discount' + first input) and the sheet's id input[id^="txtbillDiscountPercentage"].
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';

const COMPANY = 'QA Grocery';
const ITEM = 'QA_Item_GST12';
const BILL_DISC = 'input[id^="txtbillDiscountPercentage"] >> visible=true';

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

/** 'Invoice Value : 215.99' of the open bill (div.bill-value-text, TC_GRBI_086). */
async function invoiceValue(app: App): Promise<number> {
  if (app.failed) return 0;
  const t = await app.page.locator('div.bill-value-text').first().innerText({ timeout: 5000 }).catch(() => '');
  await app.note(`Invoice Value on screen: ${t.trim()}`);
  return os.num(t.replace(/^[^:]*:/, ''));
}

/** The bill discount amount next to the Bill Disc. % box. TODO live: its id (the amount box after the % box). */
async function billDiscAmount(app: App): Promise<number | null> {
  if (app.failed) return null;
  const box = app.page.locator('xpath=(//input[starts-with(@id,"txtbillDiscountAmount") or starts-with(@id,"txtbillDiscountAmt")] | //label[normalize-space()="Bill Discount"]/following::input[2])[1]');
  if (!(await box.count())) return null;
  return os.num(await box.inputValue({ timeout: 5000 }).catch(() => ''));
}

test('Bill discount is asked in grocery sale bill by default (saleBillDiscount = Yes)',
  { tag: ['@TC_GRBI_393', '@p2', '@sales', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_393', createsData: false });
  let goods = 0;
  let before = 0;
  await test.step('1. Log in and open the QA Grocery company', async () => {
    await app.useCompany(COMPANY);
    await ensureItem(app, ITEM);
  });

  await test.step("2. Optional check: Settings icon > Control Room > Configure, search 'Discount', open 'Ask Bill Discount & Item Discount on Sale Billing' > Configure and read that 'Bill Discount' is ticked; press Esc", async () => {
    // TODO live: the Configure window's row and tick labels as careportal:308988 names them
    await app.assertSetting('Ask Bill Discount & Item Discount on Sale Billing > Bill Discount = Yes', { note: "precondition: 'Bill Discount' ticked (207 saleBillDiscount = T); not changed" });
  });

  await test.step('3-4. Open Sale > Bill and click Create; In Party Name pick QA_Party_Debtor', async () => {
    await newBill(app);
  });

  await test.step('5. Add QA_Item_GST12, Qty 2, and press Enter to finish the line', async () => {
    await addLine(app, 0, ITEM, 2, 120);
    await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: Enter finishes the line' });
    await app.sleep(1.5);
  });

  await test.step('6. Note the bill amount shown in the footer', async () => {
    if (app.failed) return;
    goods = await amountOf(app, 0);
    before = await invoiceValue(app);
    await app.note(`goods value ${goods.toFixed(2)}, Invoice Value ${before.toFixed(2)}`);
  });

  await test.step("7. Move to the footer and find the 'Bill Disc.' field", async () => {
    await app.assertVisible(BILL_DISC, { note: "The footer shows the 'Bill Disc.' % field (input id starting txtbillDiscountPercentage)" });
    await app.assertEnabled(BILL_DISC, { note: 'the Bill Disc. % field is editable' });
    await app.click(BILL_DISC, { note: 'Bill Disc. %' });
  });

  await test.step('8. Type 10 in the Bill Disc. % field and press Tab', async () => {
    await app.press('Control+a', { target: BILL_DISC });
    await app.press('1', { target: BILL_DISC });
    await app.press('0', { target: BILL_DISC, note: 'Bill Disc. 10 %' });
    await app.press('Tab');
    await app.sleep(2);
  });

  await test.step('9. Read the bill discount amount and the net bill amount again', async () => {
    if (app.failed) return;
    await app.screenshot('TC_GRBI_393');
    const want = Math.round(goods * 10) / 100;
    const disc = await billDiscAmount(app);
    const after = await invoiceValue(app);
    expect(disc, 'the bill discount amount is shown').not.toBeNull();
    expect(disc, `the bill discount amount is 10% of the goods value (${goods.toFixed(2)} x 10% = ${want.toFixed(2)})`).toBeCloseTo(want, 2);
    // the Invoice Value may carry the company's Round Off (at most 0.50 either way)
    expect(before - after, `the net invoice value drops by that amount (${before.toFixed(2)} - ${want.toFixed(2)})`).toBeCloseTo(want, 0);
    expect(await windows(app), 'No error message is shown').not.toMatch(/error|invalid|not allowed/i);
  });

  await test.step('10. Press Esc and choose No so the bill is not saved', async () => {
    await os.home(app);
  });
});
