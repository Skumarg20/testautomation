// TC_GARM_130: Delete an item that has variant stock is refused   (P2; QA Garment)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it pressed Delete on the shared QA_Shirt (a wrong answer of the
// app would have deleted the QA master item) and checked only that 'Record deleted successfully' was not shown.
// Test data the script makes itself: instead of QA_Shirt, a NEW parameter item per run in QA_Shirt's group 'Garment'
// (Design / Color / Size) - QA_Shirt_GARM_130_<ddHHmmss> - with variant stock from ONE purchase bill (Invoice
// QA-G130_<ddHHmmss>, supplier QA_Supplier_Reg): Black-S x1 and Red-M x2. So a wrong delete can never hit QA master data.
// Screens / selectors: Create Item as lib/testData.ensureItem + Groups; Purchase > Bill + 'Selected Product' window
// (purchase/TC_GARM_044, never seen live: the dropdown of a row is found by the option it offers); Item List Delete button
// #Griddeletetbtn<id> and the alert 'Are you sure you want to delete the selected Record?' (sheet ref item-master-crud.md).
// Step 7: the 'Stock Summary Parameter wise' report screen has never been recorded; the variant stock is read where it was
// read live (sales/TC_GARM_071, passed): the variant list of a new sale bill (BarCode / Color / Size / balanceQty), bill not saved.
// Destructive: saves one purchase bill and one item; the item delete is expected to be refused; clean-up deletes the
// purchase bill, then the item.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import { getToasts } from '../../lib/safety';

const CO = 'QA Garment';
const GROUP = 'Garment';
const SUPPLIER = 'QA_Supplier_Reg';
const BUY = [{ color: 'Black', size: 'S', qty: 1 }, { color: 'Red', size: 'M', qty: 2 }];
const SEARCH = 'input#searchItems';
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

interface Stock { barcode: string; color: string; size: string; qty: number }

/** Create Item (fields as lib/testData.ensureItem) with Groups = `group`; saved without opening stock. */
async function createGroupItem(app: App, item: string, group: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(-20), { note: 'Item Code' });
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.click('#Groupname', { note: 'Groups' });
  await app.press('Space', { note: 'Spacebar: Parameter Groups' });
  await app.waitText('Parameter Groups');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', group, { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${group}"]`, { insideModal: true, note: `Group ${group}` });
  await app.press('Enter', { optional: true, ifText: 'Parameter Groups' });
  await app.sleep(1.5);
  await app.assertValue('#Groupname', group);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
}

/** One purchase bill of `item` with the variant rows `rows`. */
async function buyVariants(app: App, item: string, inv: string, rows: typeof BUY): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Product cell of line 1' });
  await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Product: Enter' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${item}` });
  await app.waitText('Selected Product', { note: "'Selected Product' variant window" });
  await app.sleep(1.5);
  for (let i = 0; i < rows.length; i++) {
    const v = rows[i];
    const r = `//ngb-modal-window//div[@row-index="${i}"]`;
    await app.select(`xpath=(${r}//select[option[normalize-space()="${v.size}"]])[1]`, v.size, { note: `Row ${i + 1}: Size ${v.size}` });
    await app.select(`xpath=(${r}//select[option[normalize-space()="${v.color}"]])[1]`, v.color, { note: `Row ${i + 1}: Color ${v.color}` });
    await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, v.qty, { insideModal: true, note: `Row ${i + 1}: Qty ${v.qty}` });
    await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, 200, { insideModal: true, optional: true, note: `Row ${i + 1}: Purchase Rate 200` });
    await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, 350, { insideModal: true, optional: true, note: `Row ${i + 1}: MRP 350` });
    if (i < rows.length - 1) {
      await app.press('Enter', { note: 'Next variant row' });
      await app.sleep(1);
    }
  }
  await app.click('xpath=(//ngb-modal-window[contains(.,"Selected Product")]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'OK on the variant window' });
  await app.sleep(2);
  await pur.savePurchaseBill(app);
  await os.home(app);
  await pur.findBill(app, inv);
  await os.home(app);
}

/** Variant stock of `item` from a new sale bill's variant list (steps of sales/TC_GARM_071, passed). Bill not saved. */
async function variantStock(app: App, item: string): Promise<Stock[]> {
  await os.home(app);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (walk-in bill)' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${item}"]`);
  await app.press('Enter', { note: `Enter on ${item} opens its variant list` });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  const rows = (await app.page.evaluate(() => {
    const out: { barcode: string; color: string; size: string; qty: string }[] = [];
    const t = (r: Element, c: string) => ((r.querySelector(`[col-id="${c}"]`) as HTMLElement | null)?.innerText || '').trim();
    document.querySelectorAll('ngb-modal-window [role=row][row-index]').forEach((r) => {
      const barcode = t(r, 'BarCode');
      if (barcode) out.push({ barcode, color: t(r, 'paramPredefineConfigLinkid2text'), size: t(r, 'paramPredefineConfigLinkid3text'), qty: t(r, 'balanceQty') });
    });
    return out;
  }).catch(() => [])) as { barcode: string; color: string; size: string; qty: string }[];
  const stock = rows.map((r) => ({ ...r, qty: os.num(r.qty) })).sort((a, b) => a.barcode.localeCompare(b.barcode));
  await app.note(`${item} variant stock: ${JSON.stringify(stock)}`);
  await os.home(app);
  return stock;
}

async function itemList(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill(SEARCH, item, { note: `Search ${item}` });
  await app.sleep(3);
}

test('Delete an item that has variant stock is refused',
  { tag: ['@TC_GARM_130', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_130', createsData: true });
  const item = os.freshName('QA_Shirt_GARM_130');
  const inv = os.freshName('QA-G130');
  let before: Stock[] = [];
  let mark = 0;

  try {
    await test.step('1. Log in and open the company QA Garment', async () => {
      await app.useCompany(CO);
      // precondition data: a parameter item with purchase stock in its variants
      await createGroupItem(app, item, GROUP);
      await buyVariants(app, item, inv, BUY);
      before = await variantStock(app, item);
      if (!app.failed) {
        for (const v of BUY) {
          expect(before.filter((r) => r.color === v.color && r.size === v.size).reduce((s, r) => s + r.qty, 0),
            `precondition: ${v.color}/${v.size} has stock ${v.qty}`).toBe(v.qty);
        }
      }
    });

    await test.step('2. Open Master > Inventory Master > Item (Item List)', async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
    });

    await test.step('3. Type QA_Shirt in the search box so only that row is listed; click it (row is highlighted)', async () => {
      await app.fill(SEARCH, item, { note: `Search ${item}` });
      await app.sleep(3);
      const n = app.failed ? 0 : await app.page.locator('xpath=//div[@role="row"][.//div[@col-id="Product"]]').count();
      await app.assertVisible(itemRow(item), { note: `${item} is listed` });
      expect(n, 'only the test item is listed (a Delete can hit no other item)').toBe(1);
      await app.click(`${itemRow(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
    });

    await test.step("4. Click the row's Delete button", async () => {
      mark = (await getToasts(app.page)).length;
      await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete' });
      await app.sleep(2);
    });

    await test.step("5. If the alert 'Are you sure you want to delete the selected Record?' appears, answer Yes", async () => {
      await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Are you sure you want to delete', note: 'Yes' });
      await app.sleep(3);
    });

    await test.step('6. Read the toast', async () => {
      const toasts = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
      const wins = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
      const said = `${toasts} ${wins}`.trim();
      await app.note(`The app said: ${said || '(nothing read)'}`);
      await app.screenshot('TC_GARM_130_toast');
      expect(said, 'no "Record deleted successfully"').not.toMatch(/deleted successfully/i);
      expect(said, "delete is refused with an error toast (e.g. 'Opening Available In Main Store' or an 'item is used' message)")
        .toMatch(/opening available|available in main store|used|exist|transaction|can'?t|cannot|not allowed|stock/i);
      await app.click('#btnOk', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Alert' });
      await app.press('Escape', { optional: true, ifText: 'Alert' });
    });

    await test.step('7. Clear the search and search QA_Shirt again; open Report > Stock Summary Parameter wise for QA_Shirt', async () => {
      await app.fill(SEARCH, '', { optional: true, note: 'Clear the search' });
      await app.sleep(2);
      await itemList(app, item);
      await app.assertVisible(itemRow(item), { note: `${item} is still in the Item List` });
      const after = await variantStock(app, item);
      await app.screenshot('TC_GARM_130');
      if (!app.failed) expect(after, 'its variant stock is unchanged').toEqual(before);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await pur.deleteBill(app, inv);         // every step optional
      await itemList(app, item);
      await app.click(itemRow(item), { optional: true });
      await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Clean-up: delete the test item (no stock now)' });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await os.home(app);
    });
  }
});
