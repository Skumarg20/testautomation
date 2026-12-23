// TC_GARM_112: Print Barcode Category Wise / Company Wise include parameter items' variants   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a purchase bill of QA_Shirt S/Black x1 (fresh supplier Invoice No. QA-G112_<time>),
// so a known variant has stock; deleted at the end. QA_Shirt's Category and Company are read from the Item List
// (precondition: both are set).
// QUESTION (sheet, UNVERIFIED): whether these criteria list parameter variants is not in the KB; the sheet's expected is
// asserted. "Nothing printed": the script never presses P Print (a printer cannot be seen from the browser).
// TODO live: the Category / Company picker windows are expected to work like 'Select Item' (search box, tick, Ok).
// Destructive: saves one purchase bill in QA Garment (deleted in the clean-up); nothing is printed.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local purchase steps (purchase/TC_GARM_044)
// Purchase > Bill > F2, supplier, Invoice No.: lib/purchaseSteps (live 11-15 Dec-2026). 'Selected Product' variant window:
// TODO live (selectors of purchase/TC_GARM_044 and lib/barcodeSteps.garmentPurchase, never run): Size / Color are the
// row's 1st / 2nd select, the boxes are found by id (qty / urchase / mrp), Enter on the last box adds the next row.
const CO = 'QA Garment';
const SHIRT = 'QA_Shirt';
const SUPPLIER = 'QA_Supplier_Reg';
interface Variant { size: string; color: string; qty: number; rate?: number; mrp?: number }

/** Purchase > Bill > Create (F2) -> 'Select Party' -> the supplier (created when missing) -> Start Manual Entry when asked. */
async function newPurchase(app: App): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** Product cell of line `row`: Enter -> 'Select Item' -> QA_Shirt -> Enter: the 'Selected Product' variant window opens. */
async function shirtOnLine(app: App, row: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { optional: true, note: `Product cell of line ${row + 1}` });
  await app.press('Enter', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Enter in the Product cell' });
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Space: item list (when Enter did not open it)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  await app.fill('input#searchItems', SHIRT, { insideModal: true, note: `Search ${SHIRT}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${SHIRT}` });
  await app.sleep(3);
  await app.waitText('Selected Product', { note: "'Selected Product' variant window" });
  await app.sleep(1.5);
}

/** Rows of the 'Selected Product' window: Size / Color, Qty, Purchase Rate, MRP; then OK. */
async function fillVariants(app: App, rows: Variant[]): Promise<void> {
  for (let i = 0; i < rows.length; i++) {
    const v = rows[i];
    const r = `//ngb-modal-window//div[@row-index="${i}"]`;
    await app.select(`xpath=(${r}//select)[1]`, v.size, { note: `Row ${i + 1}: Size ${v.size}` });
    await app.select(`xpath=(${r}//select)[2]`, v.color, { note: `Row ${i + 1}: Color ${v.color}` });
    await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, v.qty, { insideModal: true, note: `Row ${i + 1}: Qty ${v.qty}` });
    await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, v.rate ?? 200, { insideModal: true, note: `Row ${i + 1}: Purchase Rate ${v.rate ?? 200}` });
    await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, v.mrp ?? 350, { insideModal: true, note: `Row ${i + 1}: MRP ${v.mrp ?? 350}` });
    if (i < rows.length - 1) {
      await app.press('Enter', { note: 'Next variant row' });
      await app.sleep(1);
    }
  }
  await app.click('xpath=(//ngb-modal-window[contains(.,"Selected Product")]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'OK on the variant window' });
  await app.sleep(2);
}

/** One saved purchase bill of QA_Shirt `rows`, supplier invoice `inv`; checked in the Purchase Bill List. */
async function buyVariants(app: App, inv: string, rows: Variant[]): Promise<void> {
  await newPurchase(app);
  await pur.billHeader(app, inv);
  await shirtOnLine(app, 0);
  await fillVariants(app, rows);
  await pur.savePurchaseBill(app);
  await os.home(app);
  await pur.findBill(app, inv);
  await os.home(app);
}

// Print Barcode screen: lib/barcodeSteps (route /report/printbarcode with the top-search fallback of reports/TC_GARM_106,
// Print Criteria select#Type, picker window tick + Ok, grid read by header text, 'P Print' -> format window, 'F Preview'
// read as a PDF, Esc Close). The format window's Print is NEVER pressed: no label goes to a printer.

/** Print Criteria `criteria` -> tick `name` in its picker -> Ok; returns the QA_Shirt rows of the grid. */
async function shirtRowsBy(app: App, criteria: string, name: string): Promise<bc.GridRow[]> {
  await bc.criteria(app, criteria);
  await app.sleep(1);
  bc.needData(app.failed || (await bc.inPicker(app, name)), `${name} in the ${criteria} picker`);
  await bc.tickInPicker(app, name);
  await bc.pickerOk(app);
  return (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === SHIRT);
}

/** Expected 1 for one criteria: QA_Shirt variant rows, each with its own barcode and Size / Color. */
function checkVariants(rows: bc.GridRow[], criteria: string): void {
  expect.soft(rows.length, `${criteria}: QA_Shirt variant rows are listed`).toBeGreaterThan(0);
  const codes = rows.map((r) => bc.col(r, 'Barcode'));
  expect.soft(codes.every((c) => /\S/.test(c)), `${criteria}: every variant row has a barcode`).toBe(true);
  expect.soft(new Set(codes).size, `${criteria}: each variant row has its own barcode`).toBe(rows.length);
  expect.soft(rows.every((r) => /\S/.test(bc.col(r, 'Size')) && /\S/.test(bc.col(r, 'Color', 'Colour'))), `${criteria}: every row shows Size and Color`).toBe(true);
  expect.soft(rows.some((r) => bc.col(r, 'Color', 'Colour') === 'Black' && bc.col(r, 'Size') === 'S'), `${criteria}: the S/Black variant bought by the test is listed`).toBe(true);
}

test("Print Barcode Category Wise / Company Wise include parameter items' variants",
  { tag: ['@TC_GARM_112', '@p3', '@reports', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_112', createsData: true });
  const inv = os.freshName('QA-G112');
  let bought = false;
  let category = '';
  let company = '';
  let rows: bc.GridRow[] = [];

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      category = (await bc.itemListValue(app, SHIRT, 'Category')).trim();
      company = (await bc.itemListValue(app, SHIRT, 'Company')).trim();
      if (!app.failed) {
        expect(category, 'precondition: QA_Shirt has a Category').toBeTruthy();
        expect(company, 'precondition: QA_Shirt has a Company (manufacturer)').toBeTruthy();
      }
      bought = true;
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 1 }]);
    });

    await test.step("2. In the top search type 'print bar' and open 'Print Barcode' (heading 'Barcode Printing', store Main Store)", async () => {
      await bc.openPrintBarcode(app);
    });

    await test.step("3. Print Criteria: Category Wise, choose QA_Shirt's category", async () => {
      rows = await shirtRowsBy(app, 'Category Wise', category);
    });

    await test.step('4. Read the rows for QA_Shirt', async () => {
      bc.guard(app);
      await app.screenshot('TC_GARM_112_category');
      checkVariants(rows, 'Category Wise');
    });

    await test.step('5. Press F9 Clear', async () => {
      await app.press('F9', { note: 'F9 Clear' });
      await app.sleep(1.5);
    });

    await test.step("6. Print Criteria: Company Wise, choose QA_Shirt's company", async () => {
      rows = await shirtRowsBy(app, 'Company Wise', company);
    });

    await test.step('7. Read the rows; press F9 Clear', async () => {
      bc.guard(app);
      await app.screenshot('TC_GARM_112_company');
      checkVariants(rows, 'Company Wise');
      await app.press('F9', { note: 'F9 Clear (nothing is printed)' });
      await app.sleep(1.5);
      expect(test.info().errors, "both criteria list QA_Shirt's variant rows with their own barcodes and Size/Color").toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      if (bought) await pur.deleteBill(app, inv);   // every step optional
      await os.home(app);
    });
  }
});
