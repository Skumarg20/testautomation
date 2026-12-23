// TC_GARM_049: Delete a purchase whose variant was partly sold   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft case, no YAML steps) + backend/config/case_details.json (the sheet
// steps below, word for word).
// Screens: purchase with the variant window (titled with the item name, a grid: lib/variantSteps, live in TC_GARM_044); sale by barcode
// scan (sales/TC_GARM_086, passed) saved to the print window (lib/invoiceTemplateSteps.toPrintWindow); purchase delete
// lib/outstandingMoreSteps.deletePurchaseBill (live 14-Dec-2026: a 'Stock going in negative!' warning is OK'd, then the
// 'Do you want to delete' question is answered Yes, and the app's answer and the list are read); variant stock per barcode
// from the sale bill variant list (sales/TC_GARM_071, passed).
// Test data the script makes itself (precondition): a purchase of QA_Shirt S/Black x3 (NEW Invoice No. QA-G49_<ddHHmmss>,
// rate 200, MRP 350), then a sale of 1 of the barcode that purchase stocked, to QA_Party_Debtor.
// Expected stock is derived from the data: the barcode's stock after the sale (S) and S - 3 when the purchase is deleted
// (-1 when the purchase made a new barcode, as the sheet says).
// QUESTION: the negative-stock setting is not named (no such label in config/control_room.json); the spec cannot read it,
// so it asserts the sheet's either-or: refused with a stock message (bill kept, stock unchanged) OR deleted with the stock
// down by 3. 'Allow Modifications and Deletion in Purchase' is read (not changed) and logged.
// QUESTION: Stock Summary Parameter wise (step 5) was never recorded; the stock is read per barcode in the sale variant list
// (a negative balance may not be listed there - then the step fails).
// Destructive: saves a purchase and a sale in QA Garment; both are deleted at the end when still there.
// Written 16-Dec-2026 from the sheet steps. 19-Dec-2026: run 1 waited for a 'Selected Product' window that does not exist;
// the purchase now uses lib/variantSteps (S/Black exists in QA data as 11110001 Black/S, so no M/Red swap is needed).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as om from '../../lib/outstandingMoreSteps';
import * as it from '../../lib/invoiceTemplateSteps';
import * as id from '../../lib/invoiceDesign';
import * as cr from '../../lib/controlRoom';
import * as vs from '../../lib/variantSteps';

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

/** Product cell of line `row`: Enter -> 'Select Item' -> QA_Shirt -> Enter: the variant window opens. */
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
  // live 18-Dec-2026 (TC_GARM_040 probe P7, TC_GARM_044 passed): the window is titled with the item name (not
  // 'Selected Product') and is an ag-grid (lib/variantSteps)
  await vs.waitVariantWindow(app, SHIRT);
  await app.sleep(1.5);
}

/** Rows of the variant window (grid cells, lib/variantSteps as in TC_GARM_044): Color, Size, Qty, Purchase Rate, MRP. */
async function variantRows(app: App, rows: Variant[]): Promise<void> {
  await vs.variantRows(app, rows.map((v) => ({ color: v.color, size: v.size, qty: v.qty, rate: v.rate, mrp: v.mrp })));
}

/** F10 Save of the variant window (lib/variantSteps). */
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

test('Delete a purchase whose variant was partly sold',
  { tag: ['@TC_GARM_049', '@p2', '@purchase', '@garment', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_049', createsData: true });
  const inv = os.freshName('QA-G49');
  let code = '';
  let sold = 0;
  let saleNo = '';
  let result = { said: '', stillListed: true, asked: '' };

  try {
    await test.step('Precondition (made by the script): purchase QA_Shirt S/Black x3, then sell 1 S/Black to QA_Party_Debtor', async () => {
      await app.useCompany(CO);
      const s0 = await variants(app);
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 3, rate: 200, mrp: 350 }]);
      const moved = changes(s0, await variants(app)).filter((r) => r.qty === 3);
      if (!app.failed) expect(moved.length, 'the purchase stocked exactly one barcode with 3 pieces').toBe(1);
      code = moved[0]?.barcode ?? '';
      saleNo = await newSale(app, PARTY);
      await scan(app, 0, code);
      await app.assertVisible(`xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="${SHIRT}"]][.//div[@col-id="quantity" and contains(.,"1.00")]]`, { note: `sale line: ${SHIRT} qty 1` });
      await it.toPrintWindow(app);
      await id.closePrint(app);
      await id.leaveSaleBill(app);
      sold = qtyOf(await variants(app), code);
    });

    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      const r = await cr.readSetting(app.page, 'Allow Modifications and Deletion in Purchase').catch(() => null);
      await app.note(`Allow Modifications and Deletion in Purchase = ${r ? r.value : '(not read)'}; ${code} stock after the sale ${sold}`);
    });

    await test.step('2-4. Open Purchase > Bill list and find the purchase bill; select it and press Delete; confirm the question; read the message', async () => {
      result = await om.deletePurchaseBill(app, inv);
    });

    await test.step('5. Open Report > Stock Summary Parameter wise and read S/Black', async () => {
      const after = qtyOf(await variants(app), code);
      await app.note(`Delete: ${result.stillListed ? 'refused' : 'done'} ("${result.said}" | alert: "${result.asked}"); ${code} stock ${sold} -> ${after}`);
      if (app.failed) return;
      if (result.stillListed) {
        // the app's stock message comes as the alert before the delete question (then no question, bill kept)
        expect(`${result.said} ${result.asked}`, 'deletion is refused with a stock message').toMatch(/stock/i);
        expect(after, 'stock never silently changes when the delete is refused').toBe(sold);
      } else {
        expect(after, `only when negative stock is allowed: the bill is deleted and S/Black becomes ${sold - 3}`).toBe(sold - 3);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (saleNo) await os.deleteBill(app, saleNo);
      await os.home(app);
      await pur.deleteBill(app, inv);   // every step optional: nothing happens when the bill is gone
    });
  }
});
