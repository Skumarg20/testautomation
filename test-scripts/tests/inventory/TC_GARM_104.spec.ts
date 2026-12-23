// TC_GARM_104: Print from a Barcode Generation order opens Print Barcode with that order's variants   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: its own generation order QABG<ddHHmmss> of QA_Shirt S/Black 5 and M/Red 5 (the
//   order of TC_GARM_102, same steps) - no dependence on a TC_GARM_102 run.
// Settings: Parameters wise Inventory = Yes is ensured (fixture puts it back); 'BarCode Generate' only checked; the
//   Barcode Management settings (one-way) are not touched.
// Screens: Print Barcode grid / format window read with lib/barcodeSteps (gridRows by header text, pressPrint,
//   formatOpen, closeWindows - Esc Close, never Print). TODO live: the list's Print button (text / title 'Print', as
//   utilities/FE_BT_007) and selecting the order by its row tick box (a row click opens the order view).
// Destructive: the order and its barcodes stay in QA Garment; nothing is printed.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';

// ---------------------------------------------------------------- local steps: Purchase > BarCode Generation
// TODO live: never recorded. From the code KB (barcodegenerate.md, barcode-components-analysis.md 5.2): list 'BarCode
// Generate List' (columns Order No, Order Date, Total Qty; view-only action), F2 -> 'Barcode Generation' (form controls
// orderno / orderdate), grid Product -> item picker -> the purchase parameter inventory dialog, F10 save ('Please enter
// order no' / 'No data to save'). The variant dialog is filled as lib/barcodeSteps.garmentPurchase fills the same
// dialog in a purchase (row selects Size then Color, qty / rate boxes by id) - TODO live there too. The list grid is read
// by HEADER TEXT (lib/outstandingReportSteps.readGrid).
type Variant = { size: string; color: string; qty: number };
const ORDER_NO = '[formcontrolname="orderno"]';
const VARIANTS: Variant[] = [{ size: 'S', color: 'Black', qty: 5 }, { size: 'M', color: 'Red', qty: 5 }];
const P_RATE = 200;
const MRP = 350;
const S_RATE = 500;
const head = (r: osr.GridRow, re: RegExp): string => (Object.entries(r).find(([k]) => re.test(k.trim())) ?? ['', ''])[1];

/** Purchase > BarCode Generation: the list. */
async function bgList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'BarCode Generation');
  await app.waitText('Order No', { note: "'BarCode Generate List' (Order No column)" });
  await app.sleep(2);
}

/** The list rows (by header text) and the row of order `no`. */
async function bgRow(app: App, no: string): Promise<osr.GridRow | undefined> {
  if (app.failed) return undefined;
  const g = await osr.readGrid(app, 'page');
  await app.note(`BarCode Generate List: ${g.heads.join(' | ')}; ${JSON.stringify(g.rows).slice(0, 800)}`);
  return g.rows.find((r) => head(r, /^order\s*no/i) === no);
}

/** F2 on the list: 'Barcode Generation' (order date defaults to today). */
async function bgNew(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Barcode Generation');
  await app.sleep(2);
  await app.assertVisible(ORDER_NO, { note: 'Order No box' });
}

/** F10 on the generation screen; returns what the app said. */
async function bgSave(app: App): Promise<string> {
  const t0 = await bc.mark(app);
  await app.press('F10', { note: 'F10 Save' });
  await app.sleep(3);
  const said = await bc.said(app, t0);
  await app.note(`F10 said: ${said || '(nothing)'}`);
  return said;
}

/** Grid Product = QA_Shirt; in the parameter dialog the variants with Qty, Purchase Rate, MRP, Sale Rate; OK. */
async function bgShirt(app: App, variants: Variant[]): Promise<void> {
  await app.click('xpath=(//div[@role="row"][@row-index="0"][not(ancestor::ngb-modal-window)]//div[@col-id][1])[1]', { note: 'Grid: Product cell of row 1' });
  await app.press('Enter', { unlessText: 'Select Item', note: 'Product: item picker' });
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Select Item', note: 'item picker (when Enter did not open it)' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', bc.SHIRT, { insideModal: true, note: `Search ${bc.SHIRT}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${bc.SHIRT}` });
  await app.sleep(3);
  await app.waitText('Selected Product', { note: 'the parameter inventory dialog opens' });
  for (let i = 0; i < variants.length; i++) {
    const v = variants[i];
    const r = `//ngb-modal-window//div[@row-index="${i}"]`;
    await app.select(`xpath=(${r}//select)[1]`, v.size, { note: `Row ${i + 1}: Size ${v.size}` });
    await app.select(`xpath=(${r}//select)[2]`, v.color, { note: `Row ${i + 1}: Color ${v.color}` });
    await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, v.qty, { insideModal: true, note: `Qty ${v.qty}` });
    await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, P_RATE, { insideModal: true, note: `Purchase Rate ${P_RATE}` });
    await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, MRP, { insideModal: true, note: `MRP ${MRP}` });
    await app.fill(`xpath=${r}//input[contains(@id,"ale") or contains(translate(@id,"RATEA","ratea"),"ratea")]`, S_RATE, { insideModal: true, note: `Sale Rate ${S_RATE}` });
    if (i < variants.length - 1) {
      await app.press('Enter', { note: 'Next variant row' });
      await app.sleep(1);
    }
  }
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"])[last()]', { insideModal: true, note: 'OK' });
  await app.sleep(2);
}

/** Test data: a saved generation order `no` of QA_Shirt S/Black 5 and M/Red 5 (the order of TC_GARM_102). */
async function bgOrder(app: App, no: string): Promise<void> {
  await bgList(app);
  await bgNew(app);
  await app.fill(ORDER_NO, no, { note: `Order No ${no}` });
  await app.press('Enter');
  await app.sleep(1);
  await bgShirt(app, VARIANTS);
  const said = await bgSave(app);
  if (!app.failed) expect(said, `test data: order ${no} saved`).toMatch(/success|saved/i);
  await bc.okAlert(app);
  await bc.closeWindows(app);
  await os.home(app);
}

test("Print from a Barcode Generation order opens Print Barcode with that order's variants",
  { tag: ['@TC_GARM_104', '@p2', '@inventory', '@barcode-generation', '@barcode-print'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_104', createsData: true });
  const no = os.freshName('QABG').replace(/_/g, '');
  const rowX = `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${no}"]]`;
  let rows: bc.GridRow[] = [];

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(bc.GARMENT);
      await app.ensureSetting('Parameters wise Inventory = Yes');
      await app.assertSetting('BarCode Generate = Yes');
      await bgOrder(app, no);   // test data: the order of TC_GARM_102
    });

    await test.step('2. Open Purchase > BarCode Generation (list)', async () => {
      await bgList(app);
      const row = await bgRow(app, no);
      if (!app.failed) expect(row, `order ${no} is listed`).toBeTruthy();
    });

    await test.step("3. Select the order and click Print - Print Barcode opens with the order's rows", async () => {
      // a row click opens the order (view), so the order is selected with its tick box (TODO live)
      await app.click(`xpath=(${rowX}//*[contains(@class,"ag-selection-checkbox") or @type="checkbox"])[1]`, { note: `Select order ${no} (tick box)` });
      await app.click('xpath=(//button[normalize-space()="Print" or @title="Print" or contains(@class,"print")][not(ancestor::ngb-modal-window)])[1]', { note: 'Print' });
      await app.waitText('Barcode Printing');
      await app.sleep(2);
    });

    await test.step('4. Read the grid (Product, Barcode, parameter values, Print Qty)', async () => {
      rows = await bc.gridRows(app);
      await app.screenshot('TC_GARM_104');
      bc.guard(app);
      for (const v of VARIANTS) {
        const r = rows.find((x) => bc.col(x, 'Product', 'Item') === bc.SHIRT && Object.values(x).includes(v.size) && Object.values(x).includes(v.color));
        expect(r, `QA_Shirt ${v.size}/${v.color} is listed with its Size / Color`).toBeTruthy();
        expect(bc.printQty(r), `${v.size}/${v.color} Print Qty 5`).toBe(v.qty);
        expect(bc.col(r, 'Barcode'), `${v.size}/${v.color} has its barcode`).toMatch(/\d{4,}/);
      }
      expect(rows.filter((x) => bc.col(x, 'Product', 'Item')).length, "only the order's two variant rows").toBe(VARIANTS.length);
    });

    await test.step("5. Press 'P Print' - the format window opens; press Esc Close (never Print)", async () => {
      await bc.pressPrint(app);
      const open = await bc.formatOpen(app);
      if (!app.failed) expect(open, 'the format window opens').toBe(true);
      await bc.closeWindows(app);
      if (!app.failed) expect(await bc.formatOpen(app), 'Nothing is printed: the format window is closed with Esc Close').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await bc.closeWindows(app);
      await os.home(app);
    });
  }
});
