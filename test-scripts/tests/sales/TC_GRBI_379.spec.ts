// TC_GRBI_379: Net Scheme formula 1 values the fractional free as free x rate (Yes to 'Net Scheme Allowed ?')   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) typed the M.R.P into the lot cell and checked a 'Scheme.' label and
// the Invoice Value, and set the settings on the bill's settings panel to fixed values.
// Test data the script makes itself: a NEW packed item per run (QA_Item_GRBI_379_<time>, PCS, Unit in Decimal = No, M.R.P =
// Sale Rate 40, item-master Scheme 10 + Free 1) instead of 'Lux Soap 100g'; party QA_Party_Debtor (created when missing).
// Settings: Net Scheme = Yes, Ask Net Rate > netschemeFormula = 1, Free Quantity Required in Sale = Yes, Free Deal from =
// Master; all put back by the fixture (netschemeFormula through the 'Ask Net Rate' Configure window).
// Data notes: company QA Grocery (GST unregistered). Expected values from the sheet: scheme 0.5 x 40.00 = 20.00, Amount
// 5 x 40.00 - 20.00 = 180.00. The bill is never saved (stock not bought: TODO live if a line needs stock).
// Destructive: creates one item (deleted at the end); settings changed only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Grocery';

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

// ------------------------------------------------------------------ Net Scheme (sale grid)
// Code (sheet refs): 'Net Scheme Allowed ?' (global.ts:19365) is asked for a fractional free on a non-decimal item when
// Net Scheme = Yes; No -> parseInt(free), Yes -> the fraction is valued as scheme (schemevaluecal).
// TODO live: the prompt's buttons (#btnYes / #btnNo as every MargBooks confirmation), and where the scheme value is shown:
// the grid's 'Scheme' column (col-id Scheme, hidden by default) or the 'Scheme' figure under Discount Info.
const NET_PROMPT = /Net Scheme Allowed\s*\?/i;

/** Waits up to `ms` for the 'Net Scheme Allowed ?' prompt; true when it is on the screen. */
async function netPromptShown(app: App, ms: number): Promise<boolean> {
  return until(app, async () => NET_PROMPT.test(await windows(app)), ms);
}

/** Answer the open 'Net Scheme Allowed ?' prompt. */
async function answerNet(app: App, answer: 'Yes' | 'No'): Promise<void> {
  await app.click(`${M} #btn${answer} >> visible=true`, { insideModal: true, note: `Net Scheme Allowed ? -> ${answer}` });
  await until(app, async () => !NET_PROMPT.test(await windows(app)), 4000);
  await app.sleep(1.5);
}

/** Scheme value of line `row`: the grid's Scheme cell when the column is shown, else the 'Scheme' figure of the bill's
 *  Discount Info. null when neither is on the screen (the check then fails). */
async function schemeOf(app: App, row: number): Promise<number | null> {
  if (app.failed) return null;
  const c = await cell(app, row, 'Scheme');
  if (c !== '') return os.num(c);
  const foot = app.page.locator('xpath=(//*[normalize-space(text())="Scheme" or normalize-space(text())="Scheme." or normalize-space(text())="Scheme :"]/following::*[normalize-space()][1])[1]');
  if (!(await foot.count())) return null;
  return os.num(await foot.innerText({ timeout: 5000 }).catch(() => ''));
}

/** Leave line 1's Free (and Rate) cells with Enter so the line is computed; never into a prompt. */
async function finishLine(app: App): Promise<void> {
  for (const id of ['#txt-free-0', '#txt-salePurchaseRate-0']) {
    if (app.failed || NET_PROMPT.test(await windows(app))) return;
    if (await app.page.locator(`${id}:visible`).count()) {
      await app.press('Enter', { target: id, note: `Enter on ${id.slice(5, -2)}` });
      await app.sleep(1.5);
    }
  }
}

test("Net Scheme formula 1 values the fractional free as free x rate (Yes to 'Net Scheme Allowed ?')",
  { tag: ['@TC_GRBI_379', '@p1', '@sales', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_379', createsData: true });
  const item = os.freshName('QA_Item_GRBI_379');
  const RATE = 40;
  const QTY = 5;
  const FREE = 0.5;                       // 5 on a 10 + 1 scheme (sheet)
  const SCHEME = FREE * RATE;             // formula 1: free x rate = 20.00
  try {
    await test.step('1. Log in and open the company QA Grocery', async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Net Scheme = Yes', { note: 'precondition: select#ddl4109 (CR 4109) = Yes' });
      // TODO live: the field of the 'Ask Net Rate' Configure window and its option text for formula 1
      await app.setSetting('Ask Net Rate > netschemeFormula = 1', { note: 'precondition: netschemeFormula (CR 4110) = 1 (default)' });
      await app.setSetting('Free Quantity Required in Sale = Yes', { note: 'precondition: select#ddl3019 (CR 188) = Yes' });
      await app.ensureSetting('Free Deal from = Master', { note: 'the free deal comes from the item master' });
      await createItem(app, { name: item, rate: RATE, decimal: 'No', deal: 10, free: 1 });
    });

    await test.step('2-3. Press Alt+N (or Sale > Bill > Create) to open a new Sale Bill; close the Set Transaction Preferences popup if shown; Party: select QA_Party_Debtor and press Enter (cursor moves to the first Product cell)', async () => {
      await newBill(app);
    });

    await test.step(`4. Product: press Space, pick 'Lux Soap 100g', Enter; Qty: type 5, Enter (move through Free / Rate to the next line) (here ${item})`, async () => {
      await addLine(app, 0, item, QTY, RATE);
      if (!(await netPromptShown(app, 3000))) await finishLine(app);
    });

    await test.step("5. At 'Net Scheme Allowed ?' click Yes", async () => {
      const shown = await netPromptShown(app, 8000);
      if (app.failed) return;
      expect(shown, "the 'Net Scheme Allowed ?' prompt is there to answer").toBe(true);
      await answerNet(app, 'Yes');
      await finishLine(app);
    });

    await test.step('6. Read Free, scheme value and Amount; Esc - discard', async () => {
      if (!app.failed) {
        await app.screenshot('TC_GRBI_379');
        await app.note(`Free after Yes: ${await cell(app, 0, 'free')}`);
        // QUESTION: 'Row marked as net scheme' - the sheet does not say how the row shows it (no column or marker is
        // known), so it is not checked apart from the scheme value below.
        const scheme = await schemeOf(app, 0);
        expect(scheme, 'the scheme value of the line is shown (grid Scheme column or Discount Info)').not.toBeNull();
        expect(scheme, `Scheme value = ${FREE} x ${RATE.toFixed(2)} = 20.00`).toBeCloseTo(SCHEME, 2);
        // QUESTION: the sheet's 'Amount' is read from the line's '₹ Amount' column; if that column shows the gross 200.00
        // and only the bill total is net, this check fails - confirm which Amount the sheet means.
        expect(await amountOf(app, 0), `Amount = 200.00 - 20.00 = 180.00`).toBeCloseTo(QTY * RATE - SCHEME, 2);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteItem(app, item);
    });
  }
});
