// TC_MFG_011: Raw-material picker: choose a Service item; choose FG itself; choose RM-A a second time   (P2)
// Source: test-cases/library/manufacturing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet: BOM is not tied to a trade, only the Control Room switch gates the menus).
// Setting: 'Bill Of Material(BOM)' (S.No 367, select#ddl4559, default No) = Yes with app.ensureSetting; the fixture puts the original value back, pass or fail.
// Test data the script makes itself (fresh names): QA_RM_A_MFG011_<time> (Rate A 150), QA_FG_MFG011_<time> (Rate A 400) and
// QA_SVC_MFG011_<time> (Type of Supply = Service, Rate A 100); no opening stock (stock is never read).
// Messages from the code (itemmaster.component.ts:4891-4903; global.ts:19737-19739): "Can't Select Service Item!",
// "Can't Select Finised Good!" (spelled so in the app), "Can't Select Raw Material Items!"; a raw item chosen twice moves
// the cursor to its existing row (bom.itemselection.ts:111).
// Screens: never seen live with BOM on; selectors from ai-projects e2e/pages/manufacturing (bom_master.py, bom_grids.py, stock_vouchers.py) and the Angular source they cite.
// Destructive: creates 3 items (deleted at the end); nothing may be saved as a BOM.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Garment';
const MODAL = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Waits (at most `ms`) until the toasts read by `read` match `re`; returns every toast text seen. */
async function toastLike(app: App, read: () => Promise<string>, re: RegExp, ms = 15000): Promise<string> {
  for (let t = 0; t < ms && !app.pendingFailure; t += 250) {
    const s = await read();
    if (re.test(s)) return s;
    await app.page.waitForTimeout(250);
  }
  return read();
}

// Side menu (TC_INV_029 finds the group the same way). TODO live: the 'Bill of Materials' sub-group and its entries are
// found by their text / title (ai-projects e2e/pages/manufacturing/menu.py: Material Master, Material Issue, Material Received).
const STOCK_GROUP = 'xpath=(//a[contains(@class,"dropdown-toggle")][contains(normalize-space(.),"Stock Management") or contains(@title,"Stock Management")])[1]';
const STOCK_OPEN = 'xpath=(//a[@title="Stock Transfer" or normalize-space(.)="Stock Transfer" or @title="Physical Stock" or normalize-space(.)="Physical Stock"])[1]';
const BOM_GROUP = 'xpath=(//a[normalize-space(.)="Bill of Materials" or @title="Bill of Materials"])[1]';
const menuEntry = (entry: string) => `xpath=(//a[@title="${entry}" or normalize-space(.)="${entry}"])[1]`;
type BomScreen = 'Material Master' | 'Material Issue' | 'Material Received';

/** Side menu: Stock Management > Bill of Materials > `entry`. */
async function openBom(app: App, entry: BomScreen): Promise<void> {
  await os.home(app);
  if (!(await app.page.locator(STOCK_OPEN).isVisible().catch(() => false))) {
    await app.click(STOCK_GROUP, { note: 'Side menu: Stock Management' });
    await app.sleep(1.5);
  }
  if (!(await app.page.locator(menuEntry(entry)).isVisible().catch(() => false))) {
    await app.click(BOM_GROUP, { note: 'Stock Management > Bill of Materials' });
    await app.sleep(1.5);
  }
  await app.click(menuEntry(entry), { note: `Bill of Materials > ${entry}` });
  await app.sleep(3);
}

const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;

/** Master > Inventory Master > Item (Alt+I): the Item List, searched for `search`. */
async function itemList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search}` });
    await app.sleep(3);
  }
}

type ItemSpec = { rate: number; opening?: number; service?: boolean; conversion?: number };

/** Create Item (fields as inventory/TC_INV_001 and TC_CPUR_165): Product, Unit PCS, the first HSN/SAC and tax category,
 *  Company Others, Rate A; Type of Supply Service / Conversion when asked; opening stock in Main Store when `opening` > 0. */
async function createItem(app: App, name: string, spec: ItemSpec): Promise<void> {
  await itemList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by a setting): the name' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  if (spec.service) {
    // ai-projects e2e/pages/manufacturing/items.py: select #typeofSupply, option "Service" (createitem.component.html:112)
    await app.select('#typeofSupply', 'Service', { note: 'Type of Supply = Service' });
    await app.sleep(1);
  }
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN/SAC list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN/SAC' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill(`xpath=//${MODAL}//input[@id="SearchBox" or contains(@placeholder,"Search")]`, 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="Others"]`, { insideModal: true, note: 'Others' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  if (spec.conversion) {
    // shown only with 'One To Many & Many To One required?' = Yes (ai-projects items.py: #txtunitConversion)
    await app.fill('#txtunitConversion', spec.conversion, { note: `Conversion ${spec.conversion}` });
    await app.assertValue('#txtunitConversion', spec.conversion);
  }
  await app.fill('#txtratea', spec.rate, { note: `Rate A ${spec.rate}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  if (spec.opening) {
    await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening stock' });
    await app.sleep(2);
    await app.fill('#itemOpening', spec.opening, { insideModal: true, note: `Opening Qty. ${spec.opening} (Store: the default, Main Store)` });
    const toasts = os.watchToasts(app);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Save")]', { insideModal: true, note: 'Save the opening' });
    await app.note(`TEST DATA: ${name} opening ${spec.opening}: ${await toastLike(app, toasts, /./, 8000)}`);
  } else {
    await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  }
  await app.sleep(2);
  await os.home(app);
}

/** Clean-up: delete the item when the app allows it (an item with stock or used in a voucher may be refused: it stays). */
async function deleteItem(app: App, name: string): Promise<void> {
  await itemList(app, name);
  if (!(await app.page.locator(`xpath=${ITEM_ROW(name)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { optional: true, note: `Row ${name}` });
  await app.click(`xpath=${ITEM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${name}` });
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
  await app.sleep(3);
}

// BOM editor and list (ai-projects e2e/pages/manufacturing/bom_master.py, bom_grids.py; billofmaterialmaster.html:26-112):
// header #txtbomname / #txtitemname / #txtqty; grids #rmcproduct (raw), #byproduct, #additional with footers #<id>Foot;
// list /transaction/billofmaterial, columns bomName / product / quantity / byproductQuantity / billDate. Not seen live yet.
const RAW = '#rmcproduct';
const BYP = '#byproduct';
const ADD = '#additional';
const SAVED = /Record saved successfully\./i;
const gridCell = (grid: string, row: number, col: string) => `${grid} .ag-row[row-index="${row}"] [col-id="${col}"] >> nth=0`;
const BOM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="bomName"][normalize-space()="${n}"]]`;
const ROW_BTN = (n: string, what: 'Edit' | 'Delete') =>
  `xpath=${BOM_ROW(n)}//button[@title="${what}" or normalize-space()="${what}" or contains(@id,"${what.slice(1)}") or contains(@class,"${what.toLowerCase()}")]`;

/** Stock Management > Bill of Materials > Material Master: the list (heading "Material Master"), searched for `search`. */
async function bomList(app: App, search = ''): Promise<void> {
  await openBom(app, 'Material Master');
  await app.waitText('Material Master');
  await app.sleep(2);
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

/** Rows of the list whose BOM Name is `name` (the list must be open). */
async function bomRows(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${BOM_ROW(name)}`).count().catch(() => 0);
}

/** Material Master list > F2: the BOM editor opens with the cursor in BOM Name. */
async function bomNew(app: App): Promise<void> {
  await bomList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.assertVisible('#txtbomname', { note: 'the BOM editor is open' });
  await app.sleep(1.5);
}

/** In the open picker window `title`: search `text` and take its row. */
async function pickIn(app: App, title: string, text: string): Promise<void> {
  await app.waitText(title);
  await app.sleep(1);
  await app.fill(`xpath=(//${MODAL}//input[@id="SearchBox" or @id="searchItems" or @type="search" or contains(@placeholder,"Search")])[1]`, text, { insideModal: true, note: `Search ${text}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//${MODAL}//div[@role="gridcell"][normalize-space()="${text}"])[1]`, { insideModal: true, note: `Take ${text}` });
  await app.sleep(1);
  await app.press('Enter', { optional: true, ifText: title, note: `${title}: Enter (only when it is still open)` });
  await app.sleep(2);
}

/** BOM Name, Item to Produce (Select Item), Qty and Enter (the cursor goes to the Raw Materials Consumed grid). */
async function bomHeader(app: App, name: string, item: string, qty: number): Promise<void> {
  await app.fill('#txtbomname', name, { note: `BOM Name ${name}` });
  await app.click('#txtitemname', { note: 'Item to Produce' });
  await pickIn(app, 'Select Item', item);
  await app.assertValue('#txtitemname', item);
  await app.fill('#txtqty', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txtqty' });
  await app.sleep(1.5);
}

/** Item cell of grid row `row`: Space opens the picker of that grid. */
async function openPicker(app: App, grid: string, row: number, title: string): Promise<void> {
  const ed = `${grid} #txt-itemLinkID-${row}`;
  if (!(await app.page.locator(ed).first().isVisible().catch(() => false))
      && !(await app.page.getByText(title).first().isVisible().catch(() => false))) {
    await app.click(gridCell(grid, row, 'itemLinkID'), { note: `Row ${row + 1}: Item cell` });
    await app.sleep(1);
  }
  await app.press('Space', { target: ed, optional: true, unlessText: title, note: `Space: ${title}` });
  await app.waitText(title);
}

/** Quantity cell of grid row `row`: type `qty`, Enter. */
async function gridQty(app: App, grid: string, row: number, qty: number): Promise<void> {
  const inp = `${grid} .ag-row[row-index="${row}"] [col-id="quantity"] input >> nth=0`;
  if (!(await app.page.locator(inp).isVisible().catch(() => false))) {
    await app.click(gridCell(grid, row, 'quantity'), { note: `Row ${row + 1}: Quantity cell` });
    await app.sleep(1);
  }
  await app.fill(inp, qty, { note: `Row ${row + 1}: Quantity ${qty}` });
  await app.press('Enter', { target: inp });
  await app.sleep(1.5);
}

/** Raw Materials Consumed row `row`: Space, 'Select Raw Materials Item' -> `item`; Quantity `qty`, Enter. */
async function rawRow(app: App, row: number, item: string, qty: number): Promise<void> {
  await openPicker(app, RAW, row, 'Select Raw Materials Item');
  await pickIn(app, 'Select Raw Materials Item', item);
  await gridQty(app, RAW, row, qty);
}

/** Clicks Save of the open BOM editor; returns the reader of the toasts shown from then on. */
async function bomSave(app: App): Promise<() => Promise<string>> {
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[normalize-space(.)="Save" or starts-with(normalize-space(.),"Save")] >> visible=true', { note: 'Save' });
  return toasts;
}

/** A whole BOM of this run (TC_MFG_002 flow): name, finished item, qty, raw rows; F10 + Enter skips By-Product; Save. */
async function makeBom(app: App, name: string, fg: string, qty: number, raws: [string, number][]): Promise<void> {
  await bomNew(app);
  await bomHeader(app, name, fg, qty);
  for (let i = 0; i < raws.length; i++) await rawRow(app, i, raws[i][0], raws[i][1]);
  await app.press('F10', { note: 'F10: By-Product Generated' });
  await app.press('Enter', { note: 'Enter: skip By-Product' });
  await app.sleep(1);
  const said = await toastLike(app, await bomSave(app), SAVED);
  halt(app);
  expect(said, `test data: BOM ${name} saved`).toMatch(SAVED);
  await app.sleep(2);
}

/** Clean-up: Material Master list > the BOM's Delete > Yes ("Record updated successfully.", ai-projects pack K3). */
async function deleteBom(app: App, name: string): Promise<void> {
  await bomList(app, name);
  if (!(await bomRows(app, name))) return;
  await app.click(ROW_BTN(name, 'Delete'), { optional: true, note: `Delete ${name}` });
  await app.sleep(1);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
  await app.sleep(3);
}

test("Raw-material picker: choose a Service item; choose FG itself; choose RM-A a second time", { tag: ["@TC_MFG_011", "@p2", "@manufacturing", "@bom", "@negative"] }, async ({ app }) => {
  app.meta({ id: 'TC_MFG_011', createsData: true });
  const rmA = os.freshName('QA_RM_A_MFG011');
  const fg = os.freshName('QA_FG_MFG011');
  const svc = os.freshName('QA_SVC_MFG011');
  const bom = os.freshName('QA BOM 011');
  const rowsOf = async (item: string) => app.page.locator(`${RAW} .ag-row [col-id="itemLinkID"]`).filter({ hasText: item }).count();

  /** Offers `item` in the open picker `title` (the app may refuse it); returns the toasts seen. */
  const offer = async (grid: string, row: number, title: string, item: string, re: RegExp): Promise<string> => {
    await openPicker(app, grid, row, title);
    const toasts = os.watchToasts(app);
    await pickIn(app, title, item);
    const said = await toastLike(app, toasts, re, 8000);
    await app.press('Escape', { optional: true, ifText: title, note: `Close "${title}" when it stays open` });
    await app.sleep(1);
    return said;
  };

  try {
    await app.useCompany(CO);
    await app.ensureSetting('Bill Of Material(BOM) = Yes');
    await createItem(app, rmA, { rate: 150 });
    await createItem(app, fg, { rate: 400 });
    await createItem(app, svc, { rate: 100, service: true });

    await test.step("1. Open Stock Management > Bill of Materials > Material Master (list heading \"Material Master\")", async () => {
      await bomList(app);
    });

    await test.step("2. Press F2 (or click \"Create/F2\"); the BOM editor opens with the cursor in BOM Name", async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.assertVisible('#txtbomname', { note: 'the BOM editor is open' });
      await app.sleep(1.5);
    });

    await test.step("3. BOM Name, Item to Produce QA_FG, Qty 1, Enter", async () => {
      await bomHeader(app, bom, fg, 1);
    });

    await test.step("4. Row 1 Item: press Space, in \"Select Raw Materials Item\" pick QA_SVC; read the message", async () => {
      const re = /Can't Select Service Item!/i;
      const said = await offer(RAW, 0, 'Select Raw Materials Item', svc, re);
      halt(app);
      expect(said, 'Service item: "Can\'t Select Service Item!"').toMatch(re);
      expect(await rowsOf(svc), 'the row stays empty (no service item in the grid)').toBe(0);
    });

    await test.step("5. Row 1 Item: pick QA_FG (the finished item itself); read the message", async () => {
      const re = /Can't Select Finised Good!/i;
      const said = await offer(RAW, 0, 'Select Raw Materials Item', fg, re);
      halt(app);
      expect(said, 'Finished item: "Can\'t Select Finised Good!" (spelled so in the app)').toMatch(re);
      expect(await rowsOf(fg), 'the finished item is not a raw row').toBe(0);
    });

    await test.step("6. Row 1: pick QA_RM_A, Quantity 2; Row 2: pick QA_RM_A again; look at the grid", async () => {
      await rawRow(app, 0, rmA, 2);
      await openPicker(app, RAW, 1, 'Select Raw Materials Item');
      await pickIn(app, 'Select Raw Materials Item', rmA);
      await app.sleep(1);
      halt(app);
      expect(await rowsOf(rmA), `${rmA} a second time: no second row`).toBe(1);
      const at = await app.page.evaluate((grid) => {
        const a = document.activeElement as HTMLElement | null;
        const row = a?.closest(`${grid} .ag-row`) as HTMLElement | null;
        return row ? row.getAttribute('row-index') : null;
      }, RAW);
      expect(at, 'the cursor moves to its existing row (row 1)').toBe('0');
    });

    await test.step("7. Press F10 to By-Product and pick QA_RM_A as by-product; read the message", async () => {
      await app.press('Escape', { optional: true, ifText: 'Select Raw Materials Item' });
      await app.press('F10', { note: 'F10: By-Product Generated' });
      const re = /Can't Select Raw Material Items!/i;
      const said = await offer(BYP, 0, 'Select By-Product Item', rmA, re);
      halt(app);
      expect(said, 'Raw material as by-product: "Can\'t Select Raw Material Items!"').toMatch(re);
    });

    await test.step("8. Close with Esc without saving", async () => {
      await app.press('Escape', { note: 'Esc' });
      await bomList(app, bom);
      halt(app);
      expect(await bomRows(app, bom), 'nothing is saved').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteBom(app, bom);   // only if the app saved it after all
      for (const it of [fg, svc, rmA]) await deleteItem(app, it);
      await os.home(app);
    });
  }
});
