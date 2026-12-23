// TC_GRBI_164: Current stock report unit column matches the unit the quantity is shown in   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no robot steps) + backend/config/case_details.json (the
// sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_MU_BOX12_<time> with PCS and BOX 12 (masters/TC_GRBI_147's Create Item
// + Multi Unit window) and a purchase bill of 60 PCS (fresh Invoice No. QA-G164_<time>): 60 PCS = 5 BOX. Both deleted
// at the end. 'Multi Unit Required In Sale' = Yes is only READ (one-way).
// The check on screen and in both PDFs: the item's quantity and unit agree - 60 with PCS or 5 with BOX - and never 5 with
// PCS or 60 with BOX. In a PDF the item's line is checked with "<qty> <unit>" next to each other.
// QUESTION (sheet, UNVERIFIED): which unit the report should use is not known; only the agreement is asserted.
// TODO live: the Item List's stock / unit columns (read by header 'Stock' / 'Unit') and the PDF icons (by title,
// lib/outstandingReportSteps.exportReport).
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

const AGREE = /(^|[^\d.])(60(\.0+)?\s*PCS|5(\.0+)?\s*BOX)\b/i;
const CLASH = /(^|[^\d.])(60(\.0+)?\s*BOX|5(\.0+)?\s*PCS)\b/i;

/** Quantity and unit agree in `t` ("60 PCS" or "5 BOX"), and no "5 PCS" / "60 BOX". */
function agree(t: string, where: string): void {
  expect.soft(t, `${where}: quantity and unit agree (60 PCS or 5 BOX)`).toMatch(AGREE);
  expect.soft(t, `${where}: never 5 with PCS or 60 with BOX`).not.toMatch(CLASH);
}

/** The line of `item` in a PDF's text. */
const lineOf = (text: string, item: string) => text.split(/\r?\n/).find((l) => l.includes(item)) ?? '';

test('Current stock report unit column matches the unit the quantity is shown in',
  { tag: ['@TC_GRBI_164', '@p2', '@reports', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_164', createsData: true });
  const item = os.freshName('QA_MU_BOX12');
  const inv = os.freshName('QA-G164');
  let made = false;
  let bought = false;

  try {
    await test.step('1. Open Report > Current Stock and load the report for the item', async () => {
      await app.useCompany(CO);
      await app.assertSetting('Multi Unit Required In Sale = Yes', { note: 'precondition (one-way setting: read only)' });
      made = true;
      await createMultiUnitItem(app, item);
      bought = true;
      await buyPcs(app, inv, item, 60);
      await currentStock(app, item);
    });

    await test.step('2. Read the quantity and the unit column of the row', async () => {
      const r = rowsOf(await readReport(app, 'Current Stock'), item)[0];
      await app.screenshot('TC_GRBI_164_screen');
      bc.guard(app);
      expect(r, `${item} is in the report`).toBeTruthy();
      agree(`${cell(r, 'Closing Qty', 'Closing', 'Stock', 'Qty', 'Balance')} ${cell(r, 'Unit')}`, 'Current Stock on screen');
      expect(test.info().errors, 'on screen the quantity and unit label agree').toHaveLength(0);
    });

    await test.step('3. Export to PDF and read the same row', async () => {
      const file = await osr.exportReport(app, 'PDF');
      bc.guard(app);
      const line = lineOf(osr.fileText(file), item);
      await app.note(`Current Stock PDF line: ${line}`);
      expect(line, `${item} is in the PDF`).toBeTruthy();
      agree(line, 'Current Stock PDF');
      expect(test.info().errors, 'in the PDF the quantity and unit label agree').toHaveLength(0);
    });

    await test.step('4. Open Master > Item (item list) and read the stock and unit of the item', async () => {
      const stock = await bc.itemListValue(app, item, 'Stock');
      const unit = await bc.itemListValue(app, item, 'Unit');
      bc.guard(app);
      agree(`${stock} ${unit}`, 'Item List');
      expect(test.info().errors, 'in the item list the quantity and unit label agree').toHaveLength(0);
    });

    await test.step('5. Export the item list to PDF and read the same row', async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(3);
      await app.fill('input#searchItems', item, { note: `Search ${item}` });
      await app.sleep(3);
      const file = await osr.exportReport(app, 'PDF');
      bc.guard(app);
      const line = lineOf(osr.fileText(file), item);
      await app.note(`Item List PDF line: ${line}`);
      expect(line, `${item} is in the item list PDF`).toBeTruthy();
      agree(line, 'Item List PDF');
      expect(test.info().errors, 'in the item list PDF the quantity and unit label agree').toHaveLength(0);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (made) await dropItem(app, bought ? inv : '', item);
    });
  }
});
