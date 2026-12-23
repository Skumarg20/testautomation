// TC_GARM_111: Change Print Qty of one variant and Clear Qty resets the column   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a purchase bill of QA_Shirt S/Black x2 and M/Red x3 (fresh supplier Invoice No.
// QA-G111_<time>), so both variants of the sheet have stock; deleted at the end.
// QUESTION (sheet, UNVERIFIED): whether Clear Qty sets 0 or blanks the cells is not known: both count as cleared (the
// step log records which one was seen).
// TODO live: the Print Qty cell is edited by its header (lib/barcodeSteps.setPrintQty); the 'Clear Qty' / 'F9 Clear'
// buttons are found by their caption.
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

const isBlackS = (r: bc.GridRow) => bc.col(r, 'Color', 'Colour') === 'Black' && bc.col(r, 'Size') === 'S';

test('Change Print Qty of one variant and Clear Qty resets the column',
  { tag: ['@TC_GARM_111', '@p3', '@reports', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_111', createsData: true });
  const inv = os.freshName('QA-G111');
  let bought = false;
  let row = '';

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      bought = true;
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 2 }, { size: 'M', color: 'Red', qty: 3 }]);
    });

    await test.step("2. In the top search type 'print bar' and open 'Print Barcode' (heading 'Barcode Printing', store Main Store)", async () => {
      await bc.openPrintBarcode(app);
    });

    await test.step('3. Print Criteria: Item Wise, tick QA_Shirt, Ok', async () => {
      await bc.itemWise(app, [SHIRT]);
      const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === SHIRT);
      const black = rows.find((r) => isBlackS(r) && bc.printQty(r) > 1) ?? rows.find(isBlackS);
      if (!app.failed) expect(black, 'an S/Black row of QA_Shirt is listed').toBeTruthy();
      row = black ? black._row : '';
    });

    await test.step('4. In the S/Black row change Print Qty to 1', async () => {
      await bc.setPrintQty(app, row, 1);
      const r = (await bc.gridRows(app)).find((x) => x._row === row);
      expect(bc.printQty(r), 'after the edit S/Black Print Qty shows 1').toBe(1);
    });

    await test.step("5. Click 'Clear Qty' and read the Print Qty column", async () => {
      await app.click('xpath=(//button[normalize-space()="Clear Qty"][not(ancestor::ngb-modal-window)])[1]', { note: 'Clear Qty' });
      await app.sleep(2);
      const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === SHIRT);
      const shown = rows.map((r) => bc.col(r, 'Print Qty', 'Qty'));
      await app.note(`Print Qty after Clear Qty: ${JSON.stringify(shown)} (${shown.every((s) => s.trim() === '') ? 'blank' : 'numbers'})`);
      expect(rows.length, 'the rows stay listed after Clear Qty').toBeGreaterThan(0);
      for (const r of rows) expect.soft(bc.printQty(r), `row ${r._row}: Print Qty cleared (0 or blank)`).toBe(0);
      expect(test.info().errors, 'Clear Qty clears Print Qty on all rows').toHaveLength(0);
    });

    await test.step("6. Click 'F9 Clear' and read the grid", async () => {
      await app.click('xpath=(//button[normalize-space()="F9 Clear" or normalize-space()="Clear"][not(ancestor::ngb-modal-window)])[1]', { note: 'F9 Clear' });
      await app.sleep(2);
      const rows = await bc.gridRows(app);
      expect(rows.length, 'F9 Clear empties the grid').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      if (bought) await pur.deleteBill(app, inv);   // every step optional
      await os.home(app);
    });
  }
});
