// TC_GARM_038: Purchase size/colour matrix: three variants in one window, line qty = sum of variant qty   (P1)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it did not check the
// amount or the parameter panel).
// Company: QA Garment ('Parameters wise Inventory' is on in this company; not touched).
// Test data the script makes itself: a NEW supplier (QA_Supp_GARM_038_<time>, created from 'Select Party') and a fresh
// Invoice No. (G038-<time>, in place of QA-PM1, so a run never meets an older bill). The item is the QA data item QA_Shirt
// of group QA_Garment (Size S/M/L/XL, Color Black/Red/Blue/White; backend/config/qa_data.json 'QA Garment').
// Values derived from the sheet: window total 3 + 2 + 5 = 10; amount 3x200 + 2x200 + 5x220 = 2100.00.
// Selectors: the 'Selected Product' window was never recorded on the purchase side: its rows / boxes are the guesses of
// lib/barcodeSteps.garmentPurchase (row-index rows, Size = 1st select, Color = 2nd select, boxes by id). TODO live: the
// row boxes, how a new variant row is added, the total qty caption, and the right-side parameter panel of the bill.
// Destructive: saves a purchase bill in QA Garment; it is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SHIRT = 'QA_Shirt';
const WIN = '//ngb-modal-window[contains(.,"Selected Product")]';
type Row = { size: string; color: string; qty: number; rate: number; mrp: number };
const ROWS: Row[] = [
  { size: 'S', color: 'Black', qty: 3, rate: 200, mrp: 350 },
  { size: 'M', color: 'Black', qty: 2, rate: 200, mrp: 350 },
  { size: 'L', color: 'Red', qty: 5, rate: 220, mrp: 399 },
];
const TOTAL_QTY = ROWS.reduce((s, r) => s + r.qty, 0);                     // 10
const AMOUNT = ROWS.reduce((s, r) => s + r.qty * r.rate, 0);               // 2100

/** One variant row `i` of the 'Selected Product' window (boxes as lib/barcodeSteps.garmentPurchase). */
async function variantRow(app: App, i: number, v: Row): Promise<void> {
  const r = `${WIN}//div[@row-index="${i}"]`;
  await app.select(`xpath=(${r}//select)[1]`, v.size, { note: `Row ${i + 1}: Size ${v.size}` });
  await app.select(`xpath=(${r}//select)[2]`, v.color, { note: `Row ${i + 1}: Color ${v.color}` });
  await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, v.qty, { insideModal: true, note: `Qty ${v.qty}` });
  await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, v.rate, { insideModal: true, note: `P.Rate ${v.rate}` });
  await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, v.mrp, { insideModal: true, note: `MRP ${v.mrp}` });
  // TODO live: a new variant row - Enter on the last box of the row is assumed to add it (as barcodeSteps.garmentPurchase)
  await app.press('Enter', { note: 'Next variant row' });
  await app.sleep(1);
}

test('Purchase size/colour matrix: three variants in one window, line qty = sum of variant qty',
  { tag: ['@TC_GARM_038', '@p1', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_038', createsData: true });
  const supplier = os.freshName('QA_Supp_GARM_038');
  const inv = os.freshName('G038').replace('_', '-');
  let saved = false;

  try {
    await app.useCompany('QA Garment');

    await test.step('1. Open Purchase > Bill (+); Party QA_Supplier, Invoice No QA-PM1', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, inv);
    });

    await test.step('2. Product Enter, pick the item, Enter', async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2.5);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.waitText('Selected Product', { note: "'Selected Product' window" });
      await app.sleep(1.5);
    });

    await test.step('3-5. Row 1: Size S, Color Black, Qty 3, P.Rate 200, MRP 350; Row 2: Size M, Color Black, Qty 2, P.Rate 200, MRP 350; Row 3: Size L, Color Red, Qty 5, P.Rate 220, MRP 399', async () => {
      for (let i = 0; i < ROWS.length; i++) await variantRow(app, i, ROWS[i]);
    });

    await test.step('6. Read the total qty at the bottom of the window; click Save / OK', async () => {
      await app.screenshot('TC_GARM_038_window');
      // TODO live: the total caption at the bottom of the window
      const total = `xpath=(${WIN}//*[contains(normalize-space(text()),"Total")]/following::*[normalize-space(text())!=""][1])[1]`;
      expect(os.num(await app.readValue(total, 'windowTotal', { note: 'Window total qty' })), `Window total qty = ${TOTAL_QTY}`).toBe(TOTAL_QTY);
      await app.click(`xpath=(${WIN}//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]`, { insideModal: true, note: 'Save / OK' });
      await app.sleep(2);
      await app.assertNotVisible(`xpath=${WIN}`, { note: 'The variant window closes' });
    });

    await test.step('7. Read the bill line Qty and Amount and the parameter panel on the right', async () => {
      await app.screenshot('TC_GARM_038_bill');
      const qty = await app.page.locator('.ag-row[row-index="0"] .ag-cell[col-id="quantity"]').first().innerText().catch(() => '');
      const amount = await app.page.locator('.ag-row[row-index="0"] .ag-cell[col-id="DisplayAmount"]').first().innerText().catch(() => '');
      await app.note(`Line 1: qty ${qty}, amount ${amount}`);
      expect(qty.trim(), 'Bill line qty 10.00').toBe('10.00');
      expect(os.num(amount), `Amount 3x200 + 2x200 + 5x220 = ${AMOUNT.toFixed(2)} before tax`).toBeCloseTo(AMOUNT, 2);
      // TODO live: the parameter panel on the right side of the bill (outside any window)
      await app.assertVisible('xpath=(//*[normalize-space(text())="Size"][not(ancestor::ngb-modal-window)][not(ancestor::div[@role="row"])])[1]', { note: 'Parameter details (Size) on the right side of the bill' });
      await app.assertVisible('xpath=(//*[normalize-space(text())="Color"][not(ancestor::ngb-modal-window)][not(ancestor::div[@role="row"])])[1]', { note: 'Parameter details (Color) on the right side of the bill' });
    });

    await test.step('8. Press F10 / End to save the bill', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = true;
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
