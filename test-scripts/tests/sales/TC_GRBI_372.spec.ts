// TC_GRBI_372: Batch / item-master scheme free is auto picked in Sale Bill for Grocery but not for Chemist   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a NEW item per run in each company (QA_Item_GRBI_372_<time>, PCS, Unit in Decimal =
// No, M.R.P = Sale Rate 28, item-master Scheme 5 + Free 1) instead of 'Tata Salt 1kg' / 'a QA chemist item'; party
// QA_Party_Debtor (created when the company has none).
// Settings: Free Quantity Required in Sale = Yes and Free Deal from = Master in QA Grocery (set with the library and set
// back by this spec before it leaves the company); in QA Chemist Free Quantity Required in Sale = Yes is set on the Control
// Room screen (lib/crUi.screenSet) and put back in the clean-up. (The fixture's put back runs in the company open at the
// end, so a second company's settings are handled here.)
// Data notes: QA Grocery and QA Chemist are GST unregistered. Nothing is saved.
// Destructive: creates one item in each company (deleted at the end); settings changed only in QA companies.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import * as crUi from '../../lib/crUi';

const COMPANY = 'QA Grocery';
const CHEMIST = 'QA Chemist';
const FREE_SALE = 'Free Quantity Required in Sale';
const FREE_DEAL = 'Free Deal from';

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

test('Batch / item-master scheme free is auto picked in Sale Bill for Grocery but not for Chemist',
  { tag: ['@TC_GRBI_372', '@p2', '@sales', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_372', createsData: true });
  const item = os.freshName('QA_Item_GRBI_372');
  const RATE = 28;
  let groceryWas: { free: string; deal: string } | null = null;
  let chemistWas: string | null = null;
  let inChemist = false;
  try {
    await test.step('1. Log in and open the company QA Grocery', async () => {
      await app.useCompany(COMPANY);
      groceryWas = {
        free: (await cr.readSetting(app.page, FREE_SALE)).value,
        deal: (await cr.readSetting(app.page, FREE_DEAL)).value,
      };
      await app.note(`QA Grocery before the test: ${JSON.stringify(groceryWas)}`);
      await app.setSetting(`${FREE_SALE} = Yes`, { note: 'precondition: select#ddl3019 (CR 188) = Yes' });
      await app.setSetting(`${FREE_DEAL} = Master`, { note: 'the free deal comes from the item master' });
      await createItem(app, { name: item, rate: RATE, decimal: 'No', deal: 5, free: 1 });
    });

    await test.step('2-3. Press Alt+N (or Sale > Bill > Create) to open a new Sale Bill; close the Set Transaction Preferences popup if shown; Party: select QA_Party_Debtor and press Enter (cursor moves to the first Product cell)', async () => {
      await newBill(app);
    });

    await test.step(`4. Product: press Space, pick 'Tata Salt 1kg', Enter; Qty: type 5, Enter (move through Free / Rate to the next line) (here ${item})`, async () => {
      await addLine(app, 0, item, 5, RATE);
    });

    await test.step('5. Do not type Free; press Enter to the next cell and read Free', async () => {
      await app.press('Enter', { target: '#txt-free-0', note: 'Leave Free without typing' });
      await app.sleep(2);
      if (app.failed) return;
      await app.screenshot('TC_GRBI_372_grocery');
      expect(await freeOf(app, 0), 'QA Grocery: Free 1 is filled automatically').toBe(1);
    });

    await test.step('6. Esc - discard', async () => {
      await os.home(app);
      // QA Grocery's settings back as found, before the test moves to QA Chemist
      if (groceryWas) {
        await app.setSetting(`${FREE_DEAL} = ${groceryWas.deal}`, { note: 'QA Grocery: put back' });
        await app.setSetting(`${FREE_SALE} = ${groceryWas.free}`, { note: 'QA Grocery: put back' });
      }
    });

    await test.step('7. Switch to QA Chemist; repeat with the chemist item Qty 5; read Free; Esc', async () => {
      await app.useCompany(CHEMIST, { noBaseline: true });
      inChemist = true;
      if (!app.failed) chemistWas = await crUi.screenSet(app, 'select#ddl3019', 'Yes', FREE_SALE);
      await createItem(app, { name: item, rate: RATE, decimal: 'No', deal: 5, free: 1 });
      await newBill(app);
      // TODO live: a chemist bill may ask patient / doctor or open a batch window first (lib/invoiceTemplateSteps.chemistDoc)
      await addLine(app, 0, item, 5, RATE);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Leave Free without typing' });
      await app.sleep(2);
      if (!app.failed) {
        await app.screenshot('TC_GRBI_372_chemist');
        // QUESTION: the KB says the Chemist sale grid hides the Free column unless Sales Promotions = Yes; the sheet
        // says 'read Free'. If the column is not there this check fails: confirm what 'Free stays 0' means in Chemist.
        expect(await freeOf(app, 0), 'QA Chemist: Free stays 0 (no automatic free)').toBe(0);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (inChemist) {
        if (chemistWas !== null && chemistWas !== 'Yes') {
          await crUi.screenSet(app, 'select#ddl3019', chemistWas, FREE_SALE).catch((e) => app.note(`QA Chemist put back failed: ${String(e).slice(0, 160)}`));
        }
        await deleteItem(app, item);
        await app.useCompany(COMPANY, { noBaseline: true });
      }
      await deleteItem(app, item);
    });
  }
});
