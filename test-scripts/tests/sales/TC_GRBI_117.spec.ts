// TC_GRBI_117: Unticked Item flag ignores the item default and uses the next enabled level   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself, per run: agency QA_Agency_GRBI_117_<time> (default sale qty 6), category
// QA_Cat_GRBI_117_<time> (default sale qty 5) and item QA_Item_GRBI_117_<time> in them (PCS, Sale Rate 30, item
// default sale qty 3) with a NEW plain 8-digit barcode (3 + clock digits).
// Settings: Barcode Required = Master wise and Category Master = Yes (put back by the fixture); the Default Qty popup
// (Item (sale) unticked, Category (sale) unticked, Agency (sale) ticked; Default Qty = 1) typed and put back by this spec.
// Data notes: company QA Billing General (the sheet: 'QA Grocery or QA Billing General'); party Cash Account; no bill
// is saved; the agency, category and item stay (fresh names).
// TODO live (the sheet marks both UNVERIFIED): where the Default Qty popup opens in Control Room, and the default
//   sale / purchase qty boxes of the Item, Category and Agency masters.
// Expected (sheet): Qty = 6; item and category defaults are ignored because their flags are off; agency default 6 is used.
// Destructive: creates one agency, one category and one item; changes settings only in the QA company and puts them back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';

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
// ------------------------------------------------------------------ Control Room 'Default Qty' settings popup
// The sheet: Control Room > search 'Default Qty' > open its settings popup (Item / Category / Agency check boxes for
// sale and purchase, Default Qty box) - DefaultqtySalePurchaseComponent (defaultqtySalePurchase.component.ts:78-198).
// TODO live: where the popup opens (the case says UNVERIFIED) and its controls were never seen on the screen; the
// popup is opened from the row that shows 'Default Qty' (its Configure button or its settings icon) and the boxes are
// found by their caption in the window's 'Sale' part.
type Level = 'Item' | 'Category' | 'Agency';
interface DefQty { Item: boolean; Category: boolean; Agency: boolean; qty: string }
const DQ_ROW = `xpath=(//div[contains(@class,'row')][.//*[normalize-space(text())='Default Qty']]//*[self::button[normalize-space()='Configure'] or self::a or self::i or self::button][1])[1]`;
/** the Sale tick box of `level` (the first one with that caption: the Sale column comes before Purchase) */
const dqTick = (level: Level) => `xpath=((//ngb-modal-window)[last()]//*[normalize-space(text())="${level}"]/ancestor-or-self::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"])[1]`;
const DQ_BOX = `xpath=((//ngb-modal-window)[last()]//*[normalize-space(text())="Default Qty"]/following::input[not(@type="checkbox")][1])[1]`;

async function openDefQty(app: App): Promise<void> {
  await crUi.openControlRoom(app);
  await crUi.search(app, 'Default Qty').catch((e) => app.note(`Control Room search box: ${String(e).slice(0, 120)}`));
  await app.click(DQ_ROW, { note: "Open the settings popup of 'Default Qty'" });
  await app.sleep(2);
  await app.assertVisible(dqTick('Item'), { note: 'Default Qty popup: Item / Category / Agency tick boxes' });
}

async function readDefQty(app: App): Promise<DefQty> {
  const ticked = async (l: Level) => (app.failed ? false : app.page.locator(dqTick(l)).isChecked({ timeout: 5000 }).catch(() => false));
  return {
    Item: await ticked('Item'), Category: await ticked('Category'), Agency: await ticked('Agency'),
    qty: app.failed ? '' : (await app.page.locator(DQ_BOX).inputValue({ timeout: 5000 }).catch(() => '')).trim(),
  };
}

/** Sets the popup to `change` (the rest stays), Save, leaves the Control Room without saving anything else.
 *  Returns what it was. */
async function defQty(app: App, change: Partial<DefQty>): Promise<DefQty> {
  await openDefQty(app);
  const was = await readDefQty(app);
  const want: DefQty = { ...was, ...change };
  await app.note(`Default Qty popup before the test: ${JSON.stringify(was)}`);
  for (const l of ['Item', 'Category', 'Agency'] as Level[]) {
    if ((await app.page.locator(dqTick(l)).isChecked({ timeout: 5000 }).catch(() => !want[l])) !== want[l]) {
      await app.click(dqTick(l), { insideModal: true, note: `${l} (sale): ${want[l] ? 'tick' : 'untick'}` });
      await app.sleep(0.5);
    }
  }
  await app.press('Control+a', { target: DQ_BOX });
  await app.fill(DQ_BOX, want.qty, { note: `Default Qty = ${want.qty}` });
  const now = await readDefQty(app);
  if (!app.failed) {
    expect(now, 'Default Qty popup shows what was set').toEqual(want);
  }
  await app.click(`${LAST}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save (Default Qty popup)' });
  await app.sleep(2);
  await app.click(crUi.OK_BTN, { optional: true, insideModal: true, note: 'OK, if asked' });
  await app.press('Escape', { optional: true, note: 'Close the window / the Control Room' });
  await app.sleep(1.5);
  await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Control Room: Don't Save (nothing else changed)" });
  await app.sleep(1.5);
  await os.home(app);
  return was;
}

// ------------------------------------------------------------------ Category and Agency masters with a default sale qty
// backend/knowledge/inventory.yaml: Category /mstr/category (txtCategoryName, txtDefaultSaleQuantity, F2 / F10);
// Company (Agency) /agency-master/action/create (txtCName, 'More Option').
// TODO live: the agency's default sale qty box (assumed under 'More Option', same control name as Category's).
async function createCategory(app: App, name: string, saleQty: number): Promise<void> {
  await os.home(app);
  await app.goto('/mstr/category');
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(2);
  await app.fill('#txtCategoryName', name, { note: `Category Name ${name}` });
  await app.press('Control+a', { target: '#txtDefaultSaleQuantity' });
  await app.fill('#txtDefaultSaleQuantity', saleQty, { note: `Default Sale Qty. ${saleQty}` });
  await app.press('F10', { note: 'Save (F10)' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await os.home(app);
}

async function createAgency(app: App, name: string, saleQty: number): Promise<void> {
  await os.home(app);
  await app.goto('/agency-master/action/create');
  await app.waitText('Create Company');
  await app.sleep(2);
  await app.fill('#txtCName', name, { note: `Company name ${name}` });
  const qtyBox = 'xpath=(//input[@id="txtDefaultSaleQuantity" or @formcontrolname="DefaultSaleQuantity"])[1]';
  if (!app.failed && !(await app.page.locator(qtyBox).isVisible().catch(() => false))) {
    await app.click('#drpMoreOption', { note: 'More Option (shows the default quantities)' });
    await app.sleep(1.5);
  }
  await app.press('Control+a', { target: qtyBox });
  await app.fill(qtyBox, saleQty, { note: `Default Sale Qty ${saleQty}` });
  await app.press('F10', { note: 'Save (F10)' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await os.home(app);
}

test('Unticked Item flag ignores the item default and uses the next enabled level',
  { tag: ['@TC_GRBI_117', '@p2', '@sales', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_117', createsData: true });
  const agency = os.freshName('QA_Agency_GRBI_117');
  const category = os.freshName('QA_Cat_GRBI_117');
  const item = os.freshName('QA_Item_GRBI_117');
  const bc = freshBarcode('3', 8);
  const ITEM_QTY = 3;
  const CATEGORY_QTY = 5;
  const AGENCY_QTY = 6;
  let popupWas: DefQty | null = null;
  try {
    await test.step('Preconditions: company; agency with default sale qty 6; category with default sale qty 5; item with a plain barcode in that category and agency, item default sale qty 3', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Barcode Required = Master wise', { note: 'the sale bill shows a Barcode column' });
      await app.ensureSetting('Category Master = Yes', { note: 'the Category master and the item Category field' });
      await createAgency(app, agency, AGENCY_QTY);
      await createCategory(app, category, CATEGORY_QTY);
      await createItem(app, { name: item, barcode: bc, decimal: 'No', rate: 30, saleQty: ITEM_QTY, category, agency });
    });

    await test.step("1. Open Dashboard > Settings icon > Control Room > Configure, search 'Default Qty', open the settings popup, set Item (sale) unticked, Category (sale) unticked, Agency (sale) ticked and Default Qty = 1, Save", async () => {
      popupWas = await defQty(app, { Item: false, Category: false, Agency: true, qty: '1' });
    });

    await test.step('2. Open Master > Inventory Master > Item, open the test item and confirm its default sale qty = 3 (category 5, agency 6)', async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
      await app.sleep(3);
      await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]//div[@col-id="Product"]`, { note: `Row ${item}` });
      await app.press('F3', { note: 'Modify (F3)' });
      await app.waitText('Modify Item');
      await app.sleep(2);
      await app.assertValue(SALE_QTY_BOX, String(ITEM_QTY), { note: `item default sale qty = ${ITEM_QTY}` });
      await app.assertValue('#txtcompName', agency, { note: 'agency of the item (its default sale qty 6)' });
      await app.assertValue('#category', category, { note: 'category of the item (its default sale qty 5)' });
      await os.home(app);
    });

    await test.step('3-4. Open Sale > Bill and click Create (new sale bill); In Party select Cash (or any debtor) and press Enter until the cursor is in the item / barcode cell', async () => {
      await newBill(app);
    });

    await test.step(`5. Scan the item's plain barcode and press Enter (${bc})`, async () => {
      await scan(app, 0, bc);
    });

    await test.step('6. Read the Qty of the new row', async () => {
      if (app.failed) return;
      await app.screenshot('TC_GRBI_117');
      expect(await windows(app), 'no barcode alert').not.toMatch(/Not Available/i);
      expect(await cell(app, 0, 'itemLinkID'), 'the row is the scanned item').toContain(item);
      expect(os.num(await cell(app, 0, 'quantity')), 'Qty = 6: item and category defaults are ignored because their flags are off; agency default 6 is used').toBe(AGENCY_QTY);
    });

    await test.step('7. Discard the bill with Esc', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (popupWas) await defQty(app, popupWas);
    });
  }
});
