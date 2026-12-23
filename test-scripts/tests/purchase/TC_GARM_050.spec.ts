// TC_GARM_050: Item merge in purchase = Yes - same item entered twice in one purchase   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft case, no YAML steps) + backend/config/case_details.json (the sheet
// steps below, word for word).
// Screens: Purchase > Bill > F2 (lib/purchaseSteps); 'Selected Product' variant window (never seen live, TODO live in
// variantRows); variant stock per barcode from the sale bill variant list (sales/TC_GARM_071, passed).
// Setting: Control Room 'Item merge in purchase' = Yes (sheet: Garment default); the fixture puts the value found back.
// Test data the script makes itself: a NEW supplier Invoice No. per run (QA-G50_<ddHHmmss>).
// Expected stock is derived as the change per variant from before to after the purchase: S/Black +2, M/Red +1.
// QUESTION: Stock Summary Parameter wise (step 11) was never recorded; the variant stock is read in the sale bill variant
// list (the same balance per barcode). Expected 3 (record MBC-16407 when M/Red's qty is added to S/Black) is covered by
// the per-variant check failing.
// Destructive: saves one purchase bill in QA Garment (deleted at the end); changes a setting (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as vs from '../../lib/variantSteps';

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


/** Stock change of a Color / Size from `before` to `after` (all its barcodes together). */
const moved = (before: Stock[], after: Stock[], color: string, size: string) =>
  changes(before, after).filter((r) => r.color === color && r.size === size).reduce((a, r) => a + r.qty, 0);

test('Item merge in purchase = Yes - same item entered twice in one purchase',
  { tag: ['@TC_GARM_050', '@p2', '@purchase', '@garment', '@merge'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_050', createsData: true });
  const inv = os.freshName('QA-G50');
  let before: Stock[] = [];

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      await app.ensureSetting('Item merge in purchase = Yes');
      before = await variants(app);
    });

    await test.step("2-3. Open Purchase > Bill and press Create (F2) - 'Purchase Bill' window opens; Party Name: press Enter, pick QA_Supplier_Reg in 'Select Party', Enter", async () => {
      await newPurchase(app);
    });

    await test.step("4. Type Invoice No. (e.g. QA-GARM-<case no>) and keep today's Invoice Date", async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5-6. In the Product cell press Enter - 'Select Items' opens; pick QA_Shirt and press Enter - the 'Selected Product' variant window opens; Variant window: S/Black Qty 2, Purchase Rate 200, MRP 350; OK", async () => {
      await shirtOnLine(app, 0);
      await variantRows(app, [{ size: 'S', color: 'Black', qty: 2, rate: 200, mrp: 350 }]);
      await variantOk(app);
    });

    await test.step('7-8. In the next Product cell press Enter, pick QA_Shirt again; Variant window: M/Red Qty 1, Purchase Rate 200, MRP 350; OK', async () => {
      await shirtOnLine(app, 1);
      await variantRows(app, [{ size: 'M', color: 'Red', qty: 1, rate: 200, mrp: 350 }]);
      await variantOk(app);
    });

    await test.step('9. Look at the bill grid (number of QA_Shirt lines, qty)', async () => {
      await app.screenshot('TC_GARM_050_grid');
      const lines = await app.page.evaluate((item) => {
        const out: Record<string, string> = {};
        document.querySelectorAll('[role=row][row-index]').forEach((r) => {
          if (r.closest('ngb-modal-window')) return;
          const name = ((r.querySelector('[col-id="itemLinkID"]') as HTMLElement | null)?.innerText || '').trim();
          if (name === item) out[r.getAttribute('row-index') || ''] = ((r.querySelector('[col-id="quantity"]') as HTMLElement | null)?.innerText || '').trim();
        });
        return out;
      }, SHIRT).catch(() => ({} as Record<string, string>));
      await app.note(`QA_Shirt lines: ${JSON.stringify(lines)}`);
      if (app.failed) return;
      // 18-Dec-2026: soft so steps 10-11 still run and record the variant stock (the test still FAILS if these fail);
      // first run showed 2 lines {"0":"2.00","1":"1.00"} with Item merge in purchase = Yes
      expect.soft(Object.keys(lines).length, 'QA_Shirt is held in a single line').toBe(1);
      expect.soft(os.num(Object.values(lines)[0]), 'the single line has qty 3').toBe(3);
    });

    await test.step('10. Press F10 (or End) to save the bill; note the bill no. from the save message', async () => {
      await savePurchase(app, inv);
    });

    await test.step('11. Open Report > Stock Summary Parameter wise and read S/Black and M/Red', async () => {
      const after = await variants(app);
      if (app.failed) return;
      expect.soft(moved(before, after, 'Black', 'S'), 'variant stock stays separate: S/Black +2').toBe(2);
      expect.soft(moved(before, after, 'Red', 'M'), 'variant stock stays separate: M/Red +1 (not added to S/Black - MBC-16407)').toBe(1);
      expect(test.info().errors, 'S/Black 2, M/Red 1').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await pur.deleteBill(app, inv);   // every step optional
    });
  }
});
