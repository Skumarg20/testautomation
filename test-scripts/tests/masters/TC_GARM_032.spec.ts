// TC_GARM_032: Item List barcode icon on a parameter item lists one row per variant with Design / Color / Size   (P1; QA Garment)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used QA_Shirt (whose stock other tests change), so the
// Print Qty 2 / 3 of the sheet could not be checked, and it never read a row.
// Screens / selectors: Create Item as lib/testData.ensureItem + Groups (#Groupname, Spacebar, 'Parameter Groups');
// Purchase > Bill (lib/purchaseSteps) with the 'Selected Product' variant window (careportal:307766#7; purchase/TC_GARM_044 -
// never seen live: the Size / Color dropdown of a row is found by the option it offers); Item List barcode icon and the
// 'Barcode Printing' grid read by lib/barcodeSteps (fromItemList, gridRows, col, printQty; utilities/FE_BT_003).
// Test data the script makes itself: a NEW item per run in the group of QA_Shirt ('Garment' = Design / Color / Size,
// lib/barcodeSteps note) - QA_Tee_GARM_032_<ddHHmmss> - bought on ONE purchase bill (Invoice QA-G32_<ddHHmmss>, supplier
// QA_Supplier_Reg): Black-S x2 and Red-M x3, rate 200, M.R.P. 350 (the sheet's data 'an item purchased in Black-S x2 and Red-M x3').
// Destructive: saves one purchase bill and one item in QA Garment; both deleted at the end. Nothing is printed (Close only).
// Written 16-Dec-2026 from the sheet steps; run live 28/29-Dec-2026 - status: artifacts/tracker_2026-12-28/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import * as vs from '../../lib/variantSteps';

const CO = 'QA Garment';
const GROUP = 'Garment';
const SUPPLIER = 'QA_Supplier_Reg';
const BUY = [{ color: 'Black', size: 'S', qty: 2 }, { color: 'Red', size: 'M', qty: 3 }];
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

/** Create Item (fields as lib/testData.ensureItem) with Groups = `group`; saved without opening stock. */
/** Groups box of Create Item: a type-ahead list under the box (live 29-Dec-2026: Garment, QA_Garment, F2 - Create New).
 *  A click on 'Garment' took QA_Garment once (p17), so the name is typed and the list is walked with the arrow keys
 *  until the box holds exactly `group`. */
async function pickGroup(app: App, group: string): Promise<void> {
  const val = async () => (await app.page.locator('#Groupname').inputValue().catch(() => '')).trim();
  for (let down = 0; down < 4; down++) {
    await app.click('#Groupname', { note: 'Groups' });
    await app.press('Control+a', { target: '#Groupname' });
    await app.press('Backspace', { target: '#Groupname' });
    await app.fill('#Groupname', group, { note: `Groups: type ${group}` });
    await app.sleep(2);
    for (let i = 0; i < down; i++) await app.press('ArrowDown', { target: '#Groupname' });
    await app.press('Enter', { target: '#Groupname', note: `Take the list entry ${down + 1}` });
    await app.sleep(1.5);
    await app.note(`Groups after entry ${down + 1}: ${await val()}`);
    if ((await val()) === group) break;
  }
}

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
  // live 29-Dec-2026: Groups is a type-ahead drop-down under the box (Garment, QA_Garment, F2 - Create New), not a window
  await pickGroup(app, group);
  await app.assertValue('#Groupname', group);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
}

/** One purchase bill of `item` with the variant rows `rows` (Size / Color picked by the option each dropdown offers). */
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
  // live 29-Dec-2026 (p24): the variant window is titled with the item name (lib/variantSteps, live 18-Dec), not
  // 'Selected Product': ag-grid Barcode | Design | Color | Size | Qty | Free | P.Rate | MRP | ...; F10 Save
  await vs.waitVariantWindow(app, item);
  await vs.variantRows(app, rows.map((v) => ({ color: v.color, size: v.size, qty: v.qty, rate: 200, mrp: 350 })));
  await vs.variantOk(app);
  await app.sleep(2);
  await pur.savePurchaseBill(app);
  await os.home(app);
  await pur.findBill(app, inv);                  // the bill is saved
  await os.home(app);
}

async function deleteItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { optional: true });
  await app.sleep(2);
  await app.fill('input#searchItems', item, { optional: true });
  await app.sleep(3);
  await app.click(itemRow(item), { optional: true });
  await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${item}` });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

test('Item List barcode icon on a parameter item lists one row per variant with Design / Color / Size',
  { tag: ['@TC_GARM_032', '@p1', '@masters', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_032', createsData: true });
  const item = os.freshName('QA_Tee_GARM_032');
  const inv = os.freshName('QA-G32');
  let rows: bc.GridRow[] = [];

  try {
    await test.step('1. Open Master > Inventory Master > Item (Item List)', async () => {
      await app.useCompany(CO);
      // precondition data: a parameter item purchased in Black-S x2 and Red-M x3
      await createGroupItem(app, item, GROUP);
      await buyVariants(app, item, inv, BUY);
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(2);
    });

    await test.step('2-3. Find the item row; click the barcode (print) icon in the row', async () => {
      await bc.fromItemList(app, item);       // search, click the row, the row's print icon, waits 'Barcode Printing'
    });

    await test.step("4. Read the 'Barcode Printing' grid", async () => {
      bc.guard(app);
      const win = app.page.locator('ngb-modal-window:visible', { hasText: 'Barcode Printing' }).last();
      for (const b of ['Close', 'P Print', 'Clear Qty']) {
        await expect(win.getByRole('button', { name: b, exact: true }).first(), `the dialog has the button ${b}`).toBeVisible();
      }
      // live 29-Dec-2026 (p27): ag-grid draws only the columns in view (Product, Packing, Barcode, Design, Color, Size);
      // bc.gridRows scrolls the grid sideways and names each cell by its heading, so its headings are added to the check
      rows = await bc.gridRows(app);
      const heads = [...new Set([...(await win.locator('.ag-header-cell').allInnerTexts()).map((h) => h.trim()), ...rows.flatMap((r) => Object.keys(r))])];
      await app.note(`Barcode Printing headings: ${heads.join(' | ')}`);
      for (const h of ['Product', 'Packing', 'Barcode', 'Print Qty', 'Design', 'Color', 'Size']) expect(heads, `column ${h}`).toContain(h);
      await app.note(`Barcode Printing rows: ${JSON.stringify(rows)}`);
      await app.screenshot('TC_GARM_032');
      // live 29-Dec-2026 (p28): the grid is grouped - a row with the Product name, then one row per variant with a blank
      // Product (Barcode, Color, Size, Print Qty); the variant rows of the item are those after its Product row
      const at = rows.findIndex((r) => bc.col(r, 'Product', 'Item') === item);
      const mine: typeof rows = [];
      if (at >= 0) {
        const self = rows[at];
        if (bc.col(self, 'Size') || bc.col(self, 'Color')) mine.push(self);
        for (let i = at + 1; i < rows.length && !bc.col(rows[i], 'Product', 'Item'); i++) mine.push(rows[i]);
      }
      await app.note(`Variant rows of ${item}: ${JSON.stringify(mine)}`);
      expect(mine.length, 'one row per variant (Black/S and Red/M)').toBe(BUY.length);
      const codes: string[] = [];
      for (const v of BUY) {
        const r = mine.find((x) => bc.col(x, 'Color', 'Colour') === v.color && bc.col(x, 'Size') === v.size);
        expect(r, `a row for ${v.color}/${v.size}`).toBeTruthy();
        expect(bc.printQty(r), `${v.color}/${v.size} Print Qty ${v.qty}`).toBe(v.qty);
        const code = bc.col(r, 'Barcode');
        expect(code, `${v.color}/${v.size} has its own barcode`).toMatch(/\S/);
        codes.push(code);
      }
      expect(new Set(codes).size, 'each variant has its own barcode').toBe(codes.length);
    });

    await test.step('5. Click Close (do not press P Print)', async () => {
      // p29: the window shows only 'P Print', 'Clear Qty' and the X in its title bar (aria-label Close) - the X is Close
      await app.click('xpath=(//ngb-modal-window[contains(.,"Barcode Printing")]//*[self::button or self::span or self::a][@aria-label="Close" or @title="Close" or normalize-space()="×" or normalize-space()="Close" or contains(@class,"close")])[1]', { insideModal: true, note: 'Close (X)' });
      await app.sleep(1.5);
      expect(await bc.formatOpen(app), 'nothing is printed: the Print Barcode format window is not open').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await bc.closeWindows(app);
      await os.home(app);
      await pur.deleteBill(app, inv);         // every step optional
      await deleteItem(app, item);
      await os.home(app);
    });
  }
});
