// TC_GARM_044: Purchase of a parameter item auto-generates one barcode per new variant (Parameter wise)   (P1)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) only looked for rows with 'Black' / 'Red', never compared the
// numbers, and never scanned them in a sale.
// Screens: Purchase > Bill > F2 (lib/purchaseSteps); 'Selected Product' variant window (careportal:307766#7; never seen live,
// TODO live in variantRows); Print Barcode > Purchase Bill Wise (lib/barcodeSteps); the barcodes / stock of every variant
// from the sale bill variant list (sales/TC_GARM_071, passed); barcode scan in a sale (sales/TC_GARM_086, passed: the
// Parameter Info side panel shows Color / Size / barcode).
// Settings (sheet): Barcode Required = Parameter wise, Numbering Style = Automatic - Barcode Management settings are NEVER
// touched by the tests (one-way list); QA Garment is set up that way (its variants carry barcodes 11110001-11110008).
// Test data the script makes itself: a NEW supplier Invoice No. per run (QA-G44_<ddHHmmss>); supplier / customer created
// when missing.
// QUESTION: the Control Room counter is in Barcode Management, which the test does not open; 'numbers continue from the
// counter' is asserted as: both new numbers are above every barcode QA_Shirt had before, and follow each other.
// QUESTION: S/Black and M/Red already exist (11110001 / 11110002); TC_GARM_045 expects the SAME barcode for the same variant
// and MRP (MBC-18671), which contradicts 'each new variant gets its own barcode' here for S/Black at MRP 350. The sheet's
// expected (two new numbers) is asserted.
// Destructive: saves one purchase bill in QA Garment (deleted at the end); the sale bill is closed without saving.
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

/** Sale bill: Party Name -> Space -> 'Select Party' -> the party, created when missing (steps of sales/TC_GARM_057). */
async function saleParty(app: App, party: string): Promise<void> {
  await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
  await app.press('Space', { unlessText: 'Select Party', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  if (!app.failed && !(await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`).count())) {
    await app.note(`TEST DATA: ${party} is missing: creating it`);
    await os.createParty(app, party);
  } else {
    await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party ${party}` });
}

/** Barcode cell of line `row`: type `code`, Enter (steps of sales/TC_GARM_086, passed). */
async function scan(app: App, row: number, code: string): Promise<void> {
  await app.click(`xpath=//div[@row-index="${row}"]//div[@col-id="tmp_barcode"]`, { note: `Barcode cell of line ${row + 1}` });
  await app.fill(`#txt-tmp_barcode-${row}`, code, { note: `Scan ${code}` });
  await app.press('Enter', { target: `#txt-tmp_barcode-${row}` });
  await app.sleep(3);
}

/** Sale > Bill: a new bill with party `party`; returns its Bill No. */
async function newSale(app: App, party: string): Promise<string> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill (Alt+N)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await saleParty(app, party);
  return app.readValue('[formcontrolname="entryNo"]', 'saleNo', { note: 'Sale Bill No.' });
}

// live 18-Dec-2026 (run 1): S/Black and M/Red of QA_Shirt already exist (barcodes 11110001/02/05/06), so they are not NEW
// variants. The case is 'one barcode per NEW variant': each run gives the two rows a fresh Design (the Manual parameter of
// QA_Garment), which makes S/Black/<design> and M/Red/<design> new variants (test data the script makes itself).
const DESIGN = os.freshName('D44').replace('_', '');
const ROWS: Variant[] = [{ size: 'S', color: 'Black', design: DESIGN, qty: 2, rate: 200, mrp: 350 }, { size: 'M', color: 'Red', design: DESIGN, qty: 1, rate: 200, mrp: 350 }];

test('Purchase of a parameter item auto-generates one barcode per new variant (Parameter wise)',
  { tag: ['@TC_GARM_044', '@p1', '@purchase', '@garment', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_044', createsData: true });
  const inv = os.freshName('QA-G44');
  let before: Stock[] = [];
  const codes: string[] = [];
  let saleNo = '';

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      before = await variants(app);      // the barcodes QA_Shirt has now (the counter is not opened: see QUESTION)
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

    await test.step('6-7. Row 1: Size S, Color Black, Qty 2, Purchase Rate 200, MRP 350; Row 2: Size M, Color Red, Qty 1, Purchase Rate 200, MRP 350', async () => {
      await variantRows(app, ROWS);
    });

    await test.step('8. Click OK / Save on the variant window', async () => {
      await variantOk(app);
    });

    await test.step('9. Press F10 (or End) to save the bill; note the bill no. from the save message', async () => {
      await savePurchase(app, inv);
    });

    await test.step("10-11. Open Print Barcode (top search 'print bar'), Print Criteria = Purchase Bill Wise, pick this bill; read the Barcode column for S/Black and M/Red; press F9 Clear (do not print)", async () => {
      const rows = await barcodesOfBill(app, inv);
      for (const v of ROWS) codes.push(bc.col(rowFor(rows, v.color, v.size), 'Barcode'));
      await app.press('F9', { note: 'F9 Clear (nothing is printed)' });
      await app.sleep(1.5);
      await app.note(`Barcodes of the bill: S/Black ${codes[0]}, M/Red ${codes[1]}`);
      if (app.failed) return;
      const old = before.map((r) => Number(r.barcode)).filter((n) => !Number.isNaN(n));
      const top = old.length ? Math.max(...old) : 0;
      const n = codes.map(Number);
      expect.soft(codes.every((c) => /^\d+$/.test(c)), 'each variant row has a barcode').toBe(true);
      expect.soft(codes[0] !== codes[1], 'each new variant gets its own barcode (2 different numbers)').toBe(true);
      expect.soft(codes.some((c) => before.some((r) => r.barcode === c)), 'both numbers are new (not an existing QA_Shirt barcode)').toBe(false);
      expect.soft(Math.min(...n) > top, `numbers continue from the counter / pattern (above the last barcode ${top})`).toBe(true);
      expect.soft(Math.abs(n[0] - n[1]), 'the two numbers follow each other').toBe(1);
      expect(test.info().errors, 'one new barcode per variant, continuing the numbering').toHaveLength(0);
    });

    await test.step('12. Open Sale > Bill (Alt+N), party QA_Party_Debtor, type the S/Black barcode in the Barcode cell and Enter; then the M/Red barcode; close the sale with Esc without saving', async () => {
      saleNo = await newSale(app, PARTY);
      for (const [i, v] of ROWS.entries()) {
        await scan(app, i, codes[i]);
        await app.assertVisible(`xpath=//div[@row-index="${i}"][.//div[@col-id="itemLinkID" and normalize-space()="${SHIRT}"]]`, { note: `line ${i + 1} is ${SHIRT}` });
        await app.assertVisible(`xpath=//side-screen[.//p[normalize-space()="${v.color}"]][.//p[normalize-space()="${v.size}"]][.//p[normalize-space()="${codes[i]}"]]`,
          { note: `scanning ${codes[i]} loads QA_Shirt ${v.size}/${v.color}` });
      }
      await app.screenshot('TC_GARM_044_scanned');
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'close without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.saleBillList(app);
      if (!app.failed && saleNo) expect(await os.inList(app, saleNo), 'the sale bill is not saved').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await pur.deleteBill(app, inv);   // every step optional
    });
  }
});
