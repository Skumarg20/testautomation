// TC_GARM_052: Purchase return of one variant reduces only that variant's stock   (P1)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) read no stock and no supplier ledger.
// Screens: purchase with the 'Selected Product' variant window (never seen live, TODO live in variantRows); Purchase > Return
// > + (lib/outstandingMoreSteps.purchaseList; return steps of outstandingMoreSteps.purchaseReturn: Start Manual Entry,
// Select Party, 'Bill Details' with select#returnOfBill, Dr. Note No. [formcontrolname="entryNo"], F10, Mode Of Payment
// SAVE); supplier balance from Ledger Master (lib/outstandingMoreSteps.ledgerBalance); variant stock per barcode from the
// sale bill variant list (sales/TC_GARM_071, passed).
// Test data the script makes itself (precondition): a purchase of QA_Shirt S/Black x3 and M/Black x2 from QA_Supplier_Reg
// (NEW Invoice No. QA-G52_<ddHHmmss>, rate 200, MRP 350) and a NEW Dr. Note No. per run.
// Expected values are derived: the stock of the barcodes the purchase stocked (M/Black drops by 1, S/Black unchanged); the
// supplier debit = the return's Invoice Value = 1 x 200.00.
// QUESTION: QA Garment is GST Unregistered (no tax), so the return value of 1 M/Black is taken as 200.00.
// QUESTION: 'Bill Details' is answered with 'Single' (the original purchase bill); in which order the parameter window and
// Bill Details open, and the return window's variant rows, are TODO live.
// QUESTION: Stock Summary Parameter wise (step 8) was never recorded; the stock is read in the sale variant list.
// Destructive: saves a purchase and a purchase return in QA Garment; both are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as om from '../../lib/outstandingMoreSteps';

const CO = 'QA Garment';
const SUPPLIER = 'QA_Supplier_Reg';
const PARTY = 'QA_Party_Debtor';
const SHIRT = 'QA_Shirt';

interface Variant { size: string; color: string; qty: number; rate?: number; mrp?: number }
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
  await app.waitText('Selected Product', { note: "'Selected Product' variant window" });
  await app.sleep(1.5);
}

/**
 * Rows of the 'Selected Product' window: Size / Color dropdowns, Qty, Purchase Rate, MRP; then OK.
 * TODO live (selectors of the old AI scripts and lib/barcodeSteps.garmentPurchase, never run): the dropdowns are the
 * row's 1st / 2nd select, the boxes are found by their id (qty / urchase / mrp), Enter on the last box adds the next row.
 */
async function variantRows(app: App, rows: Variant[]): Promise<void> {
  for (let i = 0; i < rows.length; i++) {
    const v = rows[i];
    const r = `//ngb-modal-window//div[@row-index="${i}"]`;
    await app.select(`xpath=(${r}//select)[1]`, v.size, { note: `Row ${i + 1}: Size ${v.size}` });
    await app.select(`xpath=(${r}//select)[2]`, v.color, { note: `Row ${i + 1}: Color ${v.color}` });
    await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, v.qty, { insideModal: true, note: `Row ${i + 1}: Qty ${v.qty}` });
    if (v.rate !== undefined) await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, v.rate, { insideModal: true, note: `Row ${i + 1}: Purchase Rate ${v.rate}` });
    if (v.mrp !== undefined) await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, v.mrp, { insideModal: true, note: `Row ${i + 1}: MRP ${v.mrp}` });
    if (i < rows.length - 1) {
      await app.press('Enter', { note: 'Next variant row' });
      await app.sleep(1);
    }
  }
}

/** OK / Save of the variant window. */
async function variantOk(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window[contains(.,"Selected Product")]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'OK on the variant window' });
  await app.sleep(2);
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


/** 'Bill Details' of a return (when it is open): Returns of Bills = Single (the original purchase bill), Ok. */
async function billDetails(app: App): Promise<void> {
  if (!(await os.seen(app, 'Bill Details'))) return;
  await app.select('#returnOfBill', 'Single', { note: 'Returns of Bills = Single (the original purchase bill)' });
  await app.sleep(1.5);
  await app.click('role=button:Ok', { insideModal: true, note: 'Ok' });
  await app.sleep(2);
}

/** Supplier ledger balance with its side: Dr positive, Cr negative. */
const signed = (v: string) => (/Cr/i.test(v) ? -1 : 1) * os.num(v);

test("Purchase return of one variant reduces only that variant's stock",
  { tag: ['@TC_GARM_052', '@p1', '@purchase', '@garment', '@return'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_052', createsData: true });
  const inv = os.freshName('QA-G52');
  const drNo = `DN${Date.now().toString().slice(-7)}`;
  let sBlack = '';
  let mBlack = '';
  let stock: Stock[] = [];
  let balance = '';
  let value = 0;

  try {
    await test.step('Precondition (made by the script): purchase S/Black x3, M/Black x2 from QA_Supplier_Reg; note the supplier balance', async () => {
      await app.useCompany(CO);
      const s0 = await variants(app);
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 3, rate: 200, mrp: 350 }, { size: 'M', color: 'Black', qty: 2, rate: 200, mrp: 350 }]);
      stock = await variants(app);
      const moved = changes(s0, stock);
      sBlack = moved.find((r) => r.color === 'Black' && r.size === 'S' && r.qty === 3)?.barcode ?? '';
      mBlack = moved.find((r) => r.color === 'Black' && r.size === 'M' && r.qty === 2)?.barcode ?? '';
      if (!app.failed) expect(!!sBlack && !!mBlack, 'the purchase stocked S/Black 3 and M/Black 2').toBe(true);
      balance = await om.ledgerBalance(app, SUPPLIER);
    });

    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
    });

    await test.step('2-3. Open Purchase > Return (Purchase Return Debit Note) and create a new one; Party Name: QA_Supplier_Reg', async () => {
      await om.purchaseList(app, 'Return', true);
      await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
      await app.waitText('Select Party');
      await pur.pickParty(app, SUPPLIER);
      await billDetails(app);
      await app.fill('[formcontrolname="entryNo"]', drNo, { note: `Dr. Note No. ${drNo}` });
    });

    await test.step('4. In Product press Enter and pick QA_Shirt - the parameter window opens before Bill Details', async () => {
      await shirtOnLine(app, 0);
    });

    await test.step('5. Enter M/Black Qty 1 (leave S/Black empty); OK', async () => {
      // TODO live: the window lists the variants; the M/Black row's qty box is typed
      const box = 'xpath=(//ngb-modal-window//div[@role="row"][.//*[normalize-space()="Black"]][.//*[normalize-space()="M"]])[1]//input[contains(@id,"qty") or contains(@id,"quantity")]';
      await app.fill(box, 1, { insideModal: true, note: 'M/Black Qty 1' });
      await variantOk(app);
    });

    await test.step('6. Complete Bill Details if asked (pick the original purchase bill)', async () => {
      await billDetails(app);
    });

    await test.step('7. Press F10 (or End) to save the bill; note the bill no. from the save message', async () => {
      const t = await app.page.locator('div.bill-value-text').first().innerText().catch(() => '');
      value = os.num(t.replace(/^[^:]*:/, ''));
      await app.note(`Return Invoice Value ${value}`);
      if (!app.failed) expect(value, 'the return value of 1 M/Black = 1 x 200.00').toBe(200);
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'F10 Save' });
      await app.sleep(2.5);
      await app.press('F10', { unlessText: 'Bill Adjustment', optional: true });
      await app.sleep(2);
      if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');
      await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true, ifText: 'Mode Of Payment', note: 'Mode Of Payment: SAVE, nothing paid' });
      await app.sleep(3);
      const said = await toasts();
      await app.note(`Return save: ${said || '(no toast)'}`);
      if (!app.failed) expect(said, 'the purchase return is saved').toMatch(/saved successfully/i);
      await os.home(app);
    });

    await test.step('8. Open Report > Stock Summary Parameter wise and read S/Black and M/Black', async () => {
      const after = await variants(app);
      if (app.failed) return;
      expect.soft(qtyOf(after, mBlack), `M/Black stock drops by 1 (${qtyOf(stock, mBlack)} -> ${qtyOf(stock, mBlack) - 1})`).toBe(qtyOf(stock, mBlack) - 1);
      expect.soft(qtyOf(after, sBlack), `S/Black stays ${qtyOf(stock, sBlack)}`).toBe(qtyOf(stock, sBlack));
      expect(test.info().errors, 'only the returned variant loses stock').toHaveLength(0);
    });

    await test.step('9. Open the QA_Supplier_Reg ledger and read the new debit entry', async () => {
      const now = await om.ledgerBalance(app, SUPPLIER);
      await app.note(`${SUPPLIER} balance ${balance} -> ${now}`);
      if (!app.failed) expect(Math.round((signed(now) - signed(balance)) * 100) / 100, `supplier ledger is debited with the return value ${value.toFixed(2)}`).toBe(value);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await om.purchaseList(app, 'Return');
      await pur.deleteListRow(app, drNo);   // every step optional
      await os.home(app);
      await pur.deleteBill(app, inv);
    });
  }
});
