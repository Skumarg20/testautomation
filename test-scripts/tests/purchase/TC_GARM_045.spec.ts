// TC_GARM_045: Second purchase of an existing variant reuses its barcode and adds stock   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not read the barcode nor the stock before and after.
// Screens: Purchase > Bill > F2 (lib/purchaseSteps); 'Selected Product' variant window (never seen live, TODO live in
// variantRows); Print Barcode > Purchase Bill Wise (lib/barcodeSteps); variant stock per barcode from the sale bill variant
// list (sales/TC_GARM_071, passed).
// Data (sheet + backend/config/qa_data.json): B1 = 11110001 (QA_Shirt Black/S of purchase QA-SH1, MRP 350).
// Test data the script makes itself: a NEW supplier Invoice No. per run (QA-G45_<ddHHmmss>).
// QUESTION: the earlier purchase rate of 11110001 is not known (qa data gives MRP 350 and sale rate 300); the spec types
// MRP 350 and keeps the Purchase Rate the window offers.
// QUESTION: Stock Summary Parameter wise (step 10) was never recorded (reports/TC_GARM_114 is fixme); the S/Black stock is
// read per barcode in the sale bill variant list, the balance that report sums.
// QUESTION: live data contradicts the expected: QA-SH2 gave Black/S a second barcode 11110005. The sheet's expected (B1
// kept, MBC-18671) is asserted. Expected 3 ('rate / MRP differ') is a separate run and not part of this spec.
// Destructive: saves one purchase bill in QA Garment (deleted at the end).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as vs from '../../lib/variantSteps';
import * as bc from '../../lib/barcodeSteps';

const CO = 'QA Garment';
const SUPPLIER = 'QA_Supplier_Reg';
const PARTY = 'QA_Party_Debtor';
const SHIRT = 'QA_Shirt';

interface Variant { size: string; color: string; design?: string; qty: number; rate?: number; mrp?: number }
interface Stock { barcode: string; color: string; size: string; qty: number }

/**
 * Every QA_Shirt variant row with its stock, read in a new sale bill's variant list (steps of lib/barcodeSteps.variantStock
 * and sales/TC_GARM_071, passed: tmp_barcode cell -> Enter -> Select Item -> QA_Shirt -> 'Show All Parameter'; col-ids
 * BarCode, paramPredefineConfigLinkid2text = Color, paramPredefineConfigLinkid3text = Size, balanceQty). Bill left unsaved.
 */
async function variants(app: App): Promise<Stock[]> {
  await os.home(app);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (walk-in bill)' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', SHIRT, { insideModal: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${SHIRT}"]`);
  await app.press('Enter', { note: `Enter on ${SHIRT} opens its variant list` });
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
  const stock = rows.map((r) => ({ ...r, qty: os.num(r.qty) }));
  await app.note(`${SHIRT} variants: ${JSON.stringify(stock)}`);
  await os.home(app);
  return stock;
}

const qtyOf = (s: Stock[], barcode: string) => s.filter((r) => r.barcode === barcode).reduce((a, r) => a + r.qty, 0);
/** Stock change per barcode from `before` to `after` (only the barcodes that changed). */
function changes(before: Stock[], after: Stock[]): Stock[] {
  const codes = [...new Set([...before, ...after].map((r) => r.barcode))];
  return codes.map((b) => {
    const r = after.find((x) => x.barcode === b) ?? before.find((x) => x.barcode === b)!;
    return { ...r, qty: qtyOf(after, b) - qtyOf(before, b) };
  }).filter((r) => r.qty !== 0);
}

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
  // live 18-Dec-2026 (TC_GARM_040 run, probe P7): the window is titled with the item name, a grid (lib/variantSteps)
  await vs.waitVariantWindow(app, SHIRT);
  await app.sleep(1.5);
}

/**
 * Rows of the variant window (live 18-Dec-2026: grid cells, lib/variantSteps): Color, Size, Qty, Purchase Rate, MRP.
 */
async function variantRows(app: App, rows: Variant[]): Promise<void> {
  await vs.variantRows(app, rows.map((v) => ({ design: v.design, color: v.color, size: v.size, qty: v.qty, rate: v.rate, mrp: v.mrp })));
}

/** OK / Save of the variant window. */
async function variantOk(app: App): Promise<void> {
  await vs.variantOk(app);
}

/** Save the open purchase bill (lib/purchaseSteps.savePurchaseBill) and check it is in the Purchase Bill List. */
async function savePurchase(app: App, inv: string): Promise<void> {
  await pur.savePurchaseBill(app);
  await os.home(app);
  await pur.findBill(app, inv);
  await os.home(app);
}

/** One whole purchase of `rows` (precondition data). Returns nothing; the bill has supplier invoice `inv`. */
async function buyVariants(app: App, inv: string, rows: Variant[]): Promise<void> {
  await newPurchase(app);
  await pur.billHeader(app, inv);
  await shirtOnLine(app, 0);
  await variantRows(app, rows);
  await variantOk(app);
  await savePurchase(app, inv);
}

/** Print Barcode > Purchase Bill Wise > bill `inv`: the grid rows (Product, Barcode, Color, Size, ...). */
async function barcodesOfBill(app: App, inv: string): Promise<bc.GridRow[]> {
  await bc.openPrintBarcode(app);
  await bc.purchaseBillWise(app, inv);
  return bc.gridRows(app);
}
const rowFor = (rows: bc.GridRow[], color: string, size: string) =>
  rows.find((r) => bc.col(r, 'Color', 'Colour') === color && bc.col(r, 'Size') === size);

const B1 = '11110001';

test('Second purchase of an existing variant reuses its barcode and adds stock',
  { tag: ['@TC_GARM_045', '@p2', '@purchase', '@garment', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_045', createsData: true });
  const inv = os.freshName('QA-G45');
  let before = 0;

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      const s = await variants(app);
      if (!app.failed) expect(s.some((r) => r.barcode === B1), `QA_Shirt Black/S has barcode B1 ${B1}`).toBe(true);
      before = qtyOf(s, B1);
    });

    await test.step("2-3. Open Purchase > Bill and press Create (F2) - 'Purchase Bill' window opens; Party Name: press Enter, pick QA_Supplier_Reg in 'Select Party', Enter", async () => {
      await newPurchase(app);
    });

    await test.step("4. Type Invoice No. (e.g. QA-GARM-<case no>) and keep today's Invoice Date", async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. In the Product cell press Enter - 'Select Items' opens; pick QA_Shirt and press Enter - the 'Selected Product' variant window opens (Size, Color dropdowns, Design/Style text, Qty, Free, MRP, Purchase Rate / Sale Rate)", async () => {
      await shirtOnLine(app, 0);
    });

    await test.step('6-7. Row 1: Size S, Color Black, Qty 4, same Purchase Rate and MRP as the earlier purchase; click OK on the variant window', async () => {
      await variantRows(app, [{ size: 'S', color: 'Black', qty: 4, mrp: 350 }]);
      await variantOk(app);
    });

    await test.step('8. Press F10 (or End) to save the bill; note the bill no. from the save message', async () => {
      await savePurchase(app, inv);
    });

    await test.step('9. Open Print Barcode > Purchase Bill Wise > this bill; read the barcode of S/Black; F9 Clear', async () => {
      const rows = await barcodesOfBill(app, inv);
      const code = bc.col(rowFor(rows, 'Black', 'S'), 'Barcode');
      await app.press('F9', { note: 'F9 Clear (nothing is printed)' });
      await app.sleep(1.5);
      if (!app.failed) expect(code, `S/Black keeps barcode B1 ${B1} (no new barcode for the same item and MRP; a new one is MBC-18671)`).toBe(B1);
    });

    await test.step('10. Open Report > Stock Summary Parameter wise and read QA_Shirt S/Black closing qty', async () => {
      const after = qtyOf(await variants(app), B1);
      if (!app.failed) expect(after, `S/Black closing stock = previous stock ${before} + 4`).toBe(before + 4);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await pur.deleteBill(app, inv);   // every step optional
    });
  }
});
