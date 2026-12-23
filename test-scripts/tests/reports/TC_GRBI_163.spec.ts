// TC_GRBI_163: Stock report unit = MultiColumn shows stock split by unit   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no robot steps) + backend/config/case_details.json (the
// sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_MU_BOX12_<time> with PCS and BOX 12 (1 BOX = 12 PCS; Create Item and
// Multi Unit window as masters/TC_GRBI_147) and a purchase bill of 27 PCS (fresh Invoice No. QA-G163_<time>), so its
// stock is 27 PCS = 2 BOX + 3 PCS. Both are deleted at the end.
// Settings: 'Multi Unit Required In Sale' = Yes is only READ (one-way; QA Grocery baseline Yes); 'Stock report unit' is
// set to MultiColumn and back to Default by the case (the fixture puts the original value back too).
// QUESTION: the Multi Unit Billing configure values (No. of unit required 2, Stock show in unit = Unit 1) are not opened
// by the script (the window is not recorded); the QA Grocery baseline is used.
// QUESTION: the sheet makes Unit 1 / Unit 2 = BOX / PCS; the recorded item window makes PCS the base row and BOX 12 the
// second row - the stock is 27 PCS either way. MultiColumn is accepted as '2:3' in one cell or 2 under BOX and 3 under
// PCS (sheet: "2 BOX and 3 PCS, i.e. 2:3"; column layout UNVERIFIED).
// Destructive: saves an item and a purchase bill in QA Grocery (both deleted in the clean-up).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local report steps (no lib file is changed)
// Menu path Report > 'Combined Report' > 'Inventory Report' head: purchase/TC_CPUR_111. The grid is read by its HEADER
// TEXT with lib/outstandingReportSteps.readGrid (scrolls right so every column is drawn).
// TODO live: report/stock-parameter and report/stock-dump were never recorded: their filter is the PendingChallanReport
// filter reused (backend/knowledge/inventory.yaml), so group / store are chosen in the drop-down that offers them and
// OK / Show is pressed when the screen has one; the result columns are named by the server (Attribute<n> renamed to the
// parameter names, stockSummary-parameter.component.ts:317-331).
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField")][not(ancestor::ngb-modal-window)] >> visible=true';

/** Report (side menu): the 'Combined Report' window opens. */
async function combinedReport(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report (side menu)' });
  await app.waitText('Combined Report');
  await app.sleep(1);
}

/** In the 'Combined Report' window: the 'Inventory Report' head -> `entry`. */
async function reportEntry(app: App, entry: string): Promise<void> {
  await app.clickText('Inventory Report', { note: "'Inventory Report' head" });
  await app.sleep(1.5);
  await app.click(`xpath=(//*[normalize-space(text())="${entry}"])[1]`, { note: entry });
  await app.sleep(4);
}

/** Report > 'Combined Report' > 'Inventory Report' > `entry`. */
async function inventoryReport(app: App, entry: string): Promise<void> {
  await combinedReport(app);
  await reportEntry(app, entry);
}

/** Is `option` offered by a drop-down of the screen? */
async function offered(app: App, option: string): Promise<boolean> {
  if (app.failed) return true;
  return (await app.page.locator(`xpath=//select[option[normalize-space()="${option}"]]`).count()) > 0;
}

/** Choose `option` in the drop-down that offers it (group / store); missing test data -> BLOCKED (environment). */
async function choose(app: App, option: string, what: string): Promise<void> {
  bc.needData(await offered(app, option), `${what} '${option}' in the report's drop-down`);
  await app.select(`xpath=(//select[option[normalize-space()="${option}"]])[1]`, option, { note: `${what}: ${option}` });
  await app.sleep(3);
}

/** OK / Show of the report filter, when the screen has one. */
async function show(app: App): Promise<void> {
  await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Show" or normalize-space()="F10 Ok"][not(ancestor::ngb-modal-window)])[last()]',
    { optional: true, note: 'OK / Show (when the filter has one)' });
  await app.sleep(4);
}

/** Type `text` in the report's search box. */
async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(3);
}

/** A cell of a report row by its header caption (starts-with, letter case ignored). */
function cell(r: osr.GridRow | undefined, ...names: string[]): string {
  if (!r) return '';
  for (const n of names) {
    const k = Object.keys(r).find((h) => !h.startsWith('col:') && h.toLowerCase().replace(/\s+/g, ' ').startsWith(n.toLowerCase()));
    if (k) return r[k];
  }
  return '';
}
const isTotal = (r: osr.GridRow) => /grand\s*total|^\s*total\s*$/i.test(Object.values(r).join(' | ').slice(0, 80));
/** Data rows (Grand Total left out). */
const dataRows = (g: osr.Grid) => g.rows.filter((r) => !isTotal(r));
/** Data rows that name `item` in a cell. */
const rowsOf = (g: osr.Grid, item: string) => dataRows(g).filter((r) => Object.entries(r).some(([k, v]) => !k.startsWith('col:') && v.trim() === item));
const closingOf = (r: osr.GridRow | undefined) => os.num(cell(r, 'Closing Qty', 'Cl. Qty', 'Cl Qty', 'Closing', 'Balance'));
/** Rows of the variant color / size. */
const variant = (rows: osr.GridRow[], color: string, size: string) => rows.filter((r) => cell(r, 'Color', 'Colour') === color && cell(r, 'Size') === size);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The report grid as shown now (logged). */
async function readReport(app: App, label: string): Promise<osr.Grid> {
  if (app.failed) return { heads: [], rows: [] };
  const g = await osr.readGrid(app);
  await app.note(`${label}: heads ${JSON.stringify(g.heads)}; ${g.rows.length} rows: ${JSON.stringify(g.rows.slice(0, 12)).slice(0, 1500)}`);
  return g;
}

/** Toasts that read like an error. */
const ERROR_TOAST = /error|went wrong|failed|exception|not found/i;

// ---------------------------------------------------------------- local multi-unit steps (masters/TC_GRBI_147, 16-Dec)
// Create Item fields as lib/testData.ensureItem; the Multi Unit window: row 1 = PCS (base), row 2 = BOX with quantity 12.
const MU = '//ngb-modal-window[.//div[@row-index="0"][contains(normalize-space(.),"PCS")]]';
const cellX = (row: number, col: string) => `${MU}//div[@row-index="${row}"]//div[@col-id="${col}"]`;
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

async function typeCell(app: App, row: number, col: string, value: string | number): Promise<void> {
  await app.dblclick(`xpath=${cellX(row, col)}`, { note: `Row ${row + 1} ${col}` });
  await app.sleep(0.5);
  await app.press('Control+a');
  await app.fill(`xpath=${cellX(row, col)}//input`, value, { note: `Row ${row + 1} ${col} = ${value}` });
  await app.press('Enter');
  await app.sleep(1.5);
}

const cellText = async (app: App, row: number, col: string) =>
  app.failed ? '' : ((await app.page.locator(`xpath=${cellX(row, col)}`).first().innerText().catch(() => '')) || '').trim();

async function openMultiUnit(app: App): Promise<void> {
  await app.clickText('Multi Unit', { exact: false, note: 'Multi Unit button' });
  await app.sleep(2);
  await app.assertVisible(`xpath=${MU}`, { note: 'the multi unit window is open with PCS on row 1' });
}

/** Item with PCS and BOX 12, saved without opening stock. */
async function createMultiUnitItem(app: App, item: string): Promise<void> {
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
  await openMultiUnit(app);
  await typeCell(app, 1, 'unitName', 'BOX');
  await typeCell(app, 1, 'quantity', 12);
  expect(os.num(await cellText(app, 1, 'quantity')), 'test data: BOX = 12 PCS').toBe(12);
  await app.click(`xpath=(${MU}//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save") or contains(normalize-space(),"Close")])[last()]`,
    { insideModal: true, note: 'Close Multi Unit (keeps the rows)' });
  await app.sleep(1.5);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")][not(ancestor::ngb-modal-window)]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
}


const CO = 'QA Grocery';
const SUPPLIER = 'QA_Supplier_Reg';

/** A saved purchase bill of `pcs` PCS of `item` at rate 10 (lib/purchaseSteps; a two-unit item has no Qty cell: the
 *  quantity goes into the focused unit cell, purchaseSteps.cellAt, live 15-Dec-2026). */
async function buyPcs(app: App, inv: string, item: string, pcs: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  await pur.pickItemAt(app, 0, item);
  await pur.cellAt(app, 0, 'quantity', pcs);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: empty' });
  await pur.cellAt(app, 0, 'salePurchaseRate', 10);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc: Enter' });
  await pur.savePurchaseBill(app);
  await os.home(app);
  await pur.findBill(app, inv);
  await os.home(app);
}

/** Clean-up: the purchase bill, then the item (every step tolerant). */
async function dropItem(app: App, inv: string, item: string): Promise<void> {
  await os.home(app);
  if (inv) await pur.deleteBill(app, inv);
  await os.home(app);
  await app.press('Alt+i', { optional: true });
  await app.sleep(2);
  await app.fill('input#searchItems', item, { optional: true });
  await app.sleep(3);
  await app.click(itemRow(item), { optional: true });
  await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: 'Clean-up: delete the test item' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

/** Report > Combined Report > Inventory Report > 'Current Stock Status' (purchase/TC_CHEM_028; TODO live), item searched. */
async function currentStock(app: App, item: string): Promise<void> {
  await inventoryReport(app, 'Current Stock Status');
  await app.click('xpath=//ngb-modal-window//button[translate(normalize-space(),"ok","OK")="OK"]', { optional: true, insideModal: true, note: 'Company selection: Ok (when asked)' });
  await app.sleep(3);
  await search(app, item);
}

/** The item's row of the open report as 'Header=value' text (no col-ids). */
const rowText = (r: osr.GridRow | undefined) => Object.entries(r ?? {}).filter(([k]) => !k.startsWith('col:')).map(([k, v]) => `${k}=${v}`).join(' | ');

const only27 = (r: osr.GridRow | undefined) => Object.entries(r ?? {}).some(([k, v]) => !k.startsWith('col:') && /^\s*27(\.0+)?\s*(PCS)?\s*$/i.test(v));
const split23 = (r: osr.GridRow | undefined) => {
  const t = rowText(r);
  return /(^|[^\d.])2\s*:\s*3([^\d]|$)/.test(t)
    || (os.num(cell(r, 'BOX')) === 2 && os.num(cell(r, 'PCS')) === 3)
    || (/(^|[^\d.])2(\.0+)?\s*BOX\b/i.test(t) && /(^|[^\d.])3(\.0+)?\s*PCS\b/i.test(t));
};

test('Stock report unit = MultiColumn shows stock split by unit',
  { tag: ['@TC_GRBI_163', '@p2', '@reports', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_163', createsData: true });
  const item = os.freshName('QA_MU_BOX12');
  const inv = os.freshName('QA-G163');
  let made = false;
  let bought = false;
  let row: osr.GridRow | undefined;

  try {
    await test.step("1. Control Room > Configure, search 'Stock report unit' and set MultiColumn, Save, refresh", async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      made = true;
      await createMultiUnitItem(app, item);
      bought = true;
      await buyPcs(app, inv, item, 27);
      await app.setSetting('Stock report unit = MultiColumn');
      await app.reload();
    });

    await test.step('2. Open Report > Current Stock', async () => {
      await inventoryReport(app, 'Current Stock Status');
      await app.click('xpath=//ngb-modal-window//button[translate(normalize-space(),"ok","OK")="OK"]', { optional: true, insideModal: true, note: 'Company selection: Ok (when asked)' });
      await app.sleep(3);
    });

    await test.step('3. Filter / search the PCS / BOX item and load the report', async () => {
      await search(app, item);
    });

    await test.step('4. Read the stock columns of the item row', async () => {
      row = rowsOf(await readReport(app, 'Current Stock, MultiColumn'), item)[0];
      await app.screenshot('TC_GRBI_163_multicolumn');
      bc.guard(app);
      expect(row, `${item} is in the report`).toBeTruthy();
      expect.soft(split23(row), `MultiColumn: the stock is shown per unit, 2 BOX and 3 PCS (row: ${rowText(row)})`).toBe(true);
      expect.soft(only27(row), 'MultiColumn: not 27 only').toBe(false);
      expect(test.info().errors, 'MultiColumn: 2 BOX and 3 PCS (2:3) instead of 27 only').toHaveLength(0);
    });

    await test.step("5. Set 'Stock report unit' back to Default and reload the report to compare", async () => {
      await app.setSetting('Stock report unit = Default');
      await app.reload();
      await currentStock(app, item);
      const d = rowsOf(await readReport(app, 'Current Stock, Default'), item)[0];
      await app.screenshot('TC_GRBI_163_default');
      bc.guard(app);
      expect(only27(d), `Default: stock shown as 27 (row: ${rowText(d)})`).toBe(true);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (made) await dropItem(app, bought ? inv : '', item);
    });
  }
});
