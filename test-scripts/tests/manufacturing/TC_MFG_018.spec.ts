// TC_MFG_018: Material Receive (F2): party Production Department, today's date, FG qty 10   (P2)
// Source: test-cases/library/manufacturing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet: BOM is not tied to a trade, only the Control Room switch gates the menus).
// Setting: 'Bill Of Material(BOM)' (S.No 367, select#ddl4559, default No) = Yes with app.ensureSetting; the fixture puts the original value back, pass or fail.
// Test data the script makes itself (fresh names, Rate A filled): QA_RM_A_MFG018_<time> (Rate A 150, opening 100 in Main Store),
// QA_RM_B_MFG018_<time> (Rate A 100, opening 50), QA_FG_MFG018_<time> (Rate A 400, opening 0) and the BOM "QA BOM MFG018_<time>":
// QA_FG x 1 = QA_RM_A 2 + QA_RM_B 1.
// Data that STAYS after the run: QA_RM_A_MFG018_<time> and QA_RM_B_MFG018_<time> (an item with opening stock is refused by
// the delete - ai-projects specs/inventory.md D4); the clean-up still tries. Predefined ledger Production Department is only picked.
// Precondition issue made by the script: Material Issue to Production Department of QA_RM_A 20 + QA_RM_B 10 (10 sets).
// Expected (derived from the script's own data): Raw Materials Consumed = BOM qty x 10 sets: QA_RM_A 2 x 10 = 20 "Less",
// QA_RM_B 1 x 10 = 10 "Less"; stock QA_FG 0 + 10 = 10, QA_RM_A 100 - 20 = 80, QA_RM_B 50 - 10 = 40 (not taken out again:
// SalePurchaseCommon.cs:431-446). QA_FG rate 400 = the sheet's example and the item's Rate A.
// Raw Materials Consumed window: div.frameModal with that heading, Ok button (ai-projects stock_vouchers.py).
// Sheet toast text is " Saved successfully!" (leading space): matched as /Saved successfully!/.
// Screens: never seen live with BOM on; selectors from ai-projects e2e/pages/manufacturing (bom_master.py, bom_grids.py, stock_vouchers.py) and the Angular source they cite.
// Destructive: creates 3 items, 1 BOM, 1 Material Issue and 1 Material Received; clean-up deletes the receive, the issue,
// the BOM and the finished item.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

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

/** Item List: search the item, click "Single Item Refresh", read the Stock column (main store; col-id Opening as
 *  lib/purchaseSteps.readItemStock). TODO live: the refresh button is found by its title (ai-projects item_stock_balance.py). */
async function stockOf(app: App, item: string): Promise<number> {
  await itemList(app, item);
  await app.click(`xpath=${ITEM_ROW(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
  const toasts = os.watchToasts(app);
  await app.click('[title="Single Item Refresh"] >> visible=true', { note: 'Single Item Refresh' });
  await toastLike(app, toasts, /Refresh/i, 10000);
  await app.sleep(2);
  const v = await app.readValue(`xpath=${ITEM_ROW(item)}//div[@col-id="Opening"]`, 'stk', { note: `Stock of ${item} (main store)` });
  halt(app);
  return os.num(v);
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

// Material Issue (sale-type, /sale/matissue) and Material Received (purchase-type, /purchase/matrecieve): the common
// transaction screen (ai-projects stock_vouchers.py). F2 opens the party window; item grid as lib/purchaseSteps
// (#txt-itemLinkID-N, 'Select Item', #txt-quantity-N). Not seen live yet: the save is clicked until the app answers.
const PARTY = 'Production Department';
const ISSUE_SAVED = /Bill of Material saved successfully!/i;

/** Stock Management > Bill of Materials > `entry`, Create/F2: the party window opens. */
async function voucherNew(app: App, entry: BomScreen): Promise<void> {
  await openBom(app, entry);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(3);
  await app.assertVisible(`${MODAL} input#SearchBox`, { note: 'the party window is open' });
}

/** Line `row`: Product `item` from 'Select Item', Quantity `qty`, Enter; the rate and discount cells are passed with Enter. */
async function voucherLine(app: App, row: number, item: string, qty: number): Promise<void> {
  if (row > 0 && !(await app.page.locator(`#txt-itemLinkID-${row}`).first().isVisible().catch(() => false))) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { optional: true, note: `Line ${row + 1}: Product cell` });
    await app.sleep(1);
  }
  await pur.pickItemAt(app, row, item);
  await pur.cellAt(app, row, 'quantity', qty);
}

/** Leaves the rate (and discount) cell of line `row` with Enter, so the next line is ready. */
async function passRate(app: App, row: number): Promise<void> {
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true, note: 'Rate: Enter' });
  await app.sleep(1);
  await app.press('Enter', { target: `#txt-discount1-${row}`, optional: true, note: 'Disc: Enter' });
  await app.sleep(1);
}

/** Clicks Save until the app answers with a toast (at most 3 clicks: F10 first walks the footer boxes). */
async function voucherSave(app: App, toasts: () => Promise<string>): Promise<string> {
  for (let i = 0; i < 3 && !app.pendingFailure; i++) {
    if (await toasts()) break;
    await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true', { note: `Save (click ${i + 1})` });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true, note: 'Mode Of Payment: SAVE (only when shown)' });
    await toastLike(app, toasts, /\S/, 5000);
  }
  return toasts();
}

/** Clean-up: the voucher list of `entry` > row `no` > Delete > Yes (lib/purchaseSteps.deleteListRow, every step optional). */
async function deleteVoucher(app: App, entry: BomScreen, no: string): Promise<void> {
  if (!no) return;
  await openBom(app, entry);
  await app.sleep(2);
  await pur.deleteListRow(app, no);
}

/** Material Issue to Production Department of `lines`; returns [Bill No., the app's answer]. */
async function issue(app: App, lines: [string, number][]): Promise<[string, string]> {
  await voucherNew(app, 'Material Issue');
  await pur.pickParty(app, PARTY);
  for (let i = 0; i < lines.length; i++) {
    await voucherLine(app, i, lines[i][0], lines[i][1]);
    await passRate(app, i);
  }
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const said = await voucherSave(app, os.watchToasts(app));
  return [no, said];
}

const RECV_SAVED = /Saved successfully!/i;
const RMC = 'xpath=//*[contains(@class,"frameModal") or self::ngb-modal-window][.//*[normalize-space()="Raw Materials Consumed"]]';

test("Material Receive (F2): party Production Department, today's date, FG qty 10", { tag: ["@TC_MFG_018", "@p2", "@manufacturing", "@bom", "@stock"] }, async ({ app }) => {
  app.meta({ id: 'TC_MFG_018', createsData: true });
  const rmA = os.freshName('QA_RM_A_MFG018');
  const rmB = os.freshName('QA_RM_B_MFG018');
  const fg = os.freshName('QA_FG_MFG018');
  const bom = os.freshName('QA BOM MFG018');
  const OPEN = { a: 100, b: 50, fg: 0 };
  const PER_SET = { a: 2, b: 1 };
  const SETS = 10;
  const FG_RATE = 400;
  let issueNo = '';
  let recvNo = '';

  try {
    await app.useCompany(CO);
    await app.ensureSetting('Bill Of Material(BOM) = Yes');
    await createItem(app, rmA, { rate: 150, opening: OPEN.a });
    await createItem(app, rmB, { rate: 100, opening: OPEN.b });
    await createItem(app, fg, { rate: FG_RATE });
    await makeBom(app, bom, fg, 1, [[rmA, PER_SET.a], [rmB, PER_SET.b]]);
    const [no, said] = await issue(app, [[rmA, PER_SET.a * SETS], [rmB, PER_SET.b * SETS]]);
    issueNo = no;
    halt(app);
    expect(said, 'test data: the Material Issue of 10 sets is saved').toMatch(ISSUE_SAVED);

    await test.step("1. Open Stock Management > Bill of Materials > Material Received", async () => {
      await openBom(app, 'Material Received');
    });

    await test.step("2. Press F2 (or click \"Create/F2\")", async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.sleep(3);
      await app.assertVisible(`${MODAL} input#SearchBox`, { note: 'the party window is open' });
    });

    await test.step("3. In the party window pick \"Production Department\"", async () => {
      await pur.pickParty(app, PARTY);
    });

    await test.step("4. Leave Date as today's date and press Enter", async () => {
      await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, note: 'Date: today, Enter' });
      await app.sleep(1.5);
    });

    await test.step("5. In the item grid pick QA_FG, type Quantity 10 and press Enter", async () => {
      await pur.pickItemAt(app, 0, fg);
      await pur.cellAt(app, 0, 'quantity', SETS);
    });

    await test.step("6. The \"Raw Materials Consumed\" window opens: read Item Name, Qty and Cost of each row", async () => {
      await app.assertVisible(RMC, { note: 'the "Raw Materials Consumed" window opens' });
      await app.sleep(2);
      halt(app);
      const rows = await app.page.locator(RMC).first().evaluate((w) => [...w.querySelectorAll('.ag-center-cols-container .ag-row, .ag-body-container .ag-row')]
        .map((r) => ({ text: ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim(),
          qty: ((r.querySelector('[col-id="quantity"]') as HTMLElement | null)?.innerText || '').trim() })));
      await app.note(`Raw Materials Consumed: ${JSON.stringify(rows)}`);   // Item Name, Qty and Cost of each row
      for (const [item, per] of [[rmA, PER_SET.a], [rmB, PER_SET.b]] as [string, number][]) {
        const r = rows.find((x) => x.text.includes(item));
        expect(r, `${item} is listed`).toBeTruthy();
        expect(os.num(r!.qty), `${item} Qty = BOM qty x ${SETS} = ${per * SETS}`).toBe(per * SETS);
        expect(r!.text, `${item} is "Less"`).toMatch(/\bLess\b/);
      }
    });

    await test.step("7. Click Ok in the window", async () => {
      await app.click(`${RMC}//button[normalize-space()="Ok" or normalize-space()="OK"]`, { insideModal: true, note: 'Ok' });
      await app.sleep(2);
    });

    await test.step("8. Type the QA_FG rate (e.g. 400) and press Enter", async () => {
      await pur.cellAt(app, 0, 'salePurchaseRate', FG_RATE);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    });

    await test.step("9. Click Save", async () => {
      recvNo = await app.readValue('input[id^="txtentryNo"], [formcontrolname="entryNo"] >> nth=0', 'recvNo', { note: 'Voucher No.' });
      const said = await voucherSave(app, os.watchToasts(app));
      halt(app);
      expect(said, 'Toast " Saved successfully!"').toMatch(RECV_SAVED);
    });

    await test.step("10. Check stock: Master > Item (Item List), search the item, click \"Single Item Refresh\", read the Stock column (main store) for QA_FG, QA_RM_A, QA_RM_B", async () => {
      expect(await stockOf(app, fg), `${fg}: ${OPEN.fg} -> ${OPEN.fg + SETS}`).toBe(OPEN.fg + SETS);
      expect(await stockOf(app, rmA), `${rmA} stays ${OPEN.a - PER_SET.a * SETS} (not taken out a second time)`).toBe(OPEN.a - PER_SET.a * SETS);
      expect(await stockOf(app, rmB), `${rmB} stays ${OPEN.b - PER_SET.b * SETS} (not taken out a second time)`).toBe(OPEN.b - PER_SET.b * SETS);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteVoucher(app, 'Material Received', recvNo);
      await deleteVoucher(app, 'Material Issue', issueNo);
      await deleteBom(app, bom);
      for (const it of [fg, rmA, rmB]) await deleteItem(app, it);
      await os.home(app);
    });
  }
});
