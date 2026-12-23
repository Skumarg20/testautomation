// TC_GARM_102: Barcode Generation order creates new variant barcodes with qty and rates   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: an order number QABG<ddHHmmss> per run (the sheet's 'e.g. QA-BG-01'); the order
//   saves NEW barcodes for QA_Shirt S/Black 5 and M/Red 5 (P.Rate 200, MRP 350, Sale Rate 500) in QA Garment.
// Settings: Parameters wise Inventory = Yes is ensured (fixture puts it back). 'BarCode Generate' (ddl4381, Yes in the
//   QA baseline) is only checked. 'Barcode Required = Parameter wise' / 'Barcode Numbering Style = Automatic' belong to
//   Barcode Management (one-way): NOT checked or touched.
// Expected messages: 'Please enter order no' (F10 without an order no) and 'No data to save' (F10 with no rows) are
//   checked at steps 2 and 3, before the rows are entered (the sheet's third expected result).
// QUESTION: the success text of the save (BarcodeGenerateEnum.SaveMessage) is not in any source: checked as
//   'success' / 'saved'. 'New barcodes are generated' is checked in the opened order: each variant row has a barcode.
// Destructive: the order and its new barcodes stay in QA Garment (there is no delete for an order: view-only list).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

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

test('Barcode Generation order creates new variant barcodes with qty and rates',
  { tag: ['@TC_GARM_102', '@p2', '@inventory', '@barcode-generation'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_102', createsData: true });
  const no = os.freshName('QABG').replace(/_/g, '');
  let said = '';

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(bc.GARMENT);
      await app.ensureSetting('Parameters wise Inventory = Yes');
      await app.assertSetting('BarCode Generate = Yes');
    });

    await test.step("2. Open Purchase > BarCode Generation (list 'BarCode Generate List') and press F2 - 'Barcode Generation' opens", async () => {
      await bgList(app);
      await bgNew(app);
      const noOrder = await bgSave(app);
      if (!app.failed) expect(noOrder, "Saving without Order No gives 'Please enter order no'").toMatch(/Please enter order no/i);
      await bc.okAlert(app);
    });

    await test.step('3. Enter Order No (e.g. QA-BG-01); Order Date defaults to today', async () => {
      await app.fill(ORDER_NO, no, { note: `Order No ${no}` });
      await app.press('Enter');
      await app.sleep(1);
      await app.assertValue('xpath=(//*[@formcontrolname="orderdate"]/descendant-or-self::input)[1]', '{today}', { note: 'Order Date defaults to today' });
      const noRows = await bgSave(app);
      if (!app.failed) expect(noRows, "with no rows 'No data to save'").toMatch(/No data to save/i);
      await bc.okAlert(app);
    });

    await test.step('4-5. In the grid Product cell pick QA_Shirt - the parameter inventory dialog opens; enter S/Black Qty 5 and M/Red Qty 5 with Purchase Rate 200, MRP 350, Sale Rate 500; OK', async () => {
      await bgShirt(app, VARIANTS);
    });

    await test.step('6. Press F10 to save and read the message', async () => {
      said = await bgSave(app);
      await app.screenshot('TC_GARM_102_saved');
      if (!app.failed) expect(said, 'Order saves with a success message').toMatch(/success|saved/i);
      await bc.okAlert(app);
      await bc.closeWindows(app);
    });

    await test.step('7. Look at the list', async () => {
      await bgList(app);
      const row = await bgRow(app, no);
      bc.guard(app);
      expect(row, `the list shows order ${no}`).toBeTruthy();
      expect(head(row!, /^order\s*date/i).replace(/\D/g, ''), 'Order Date = today').toContain(dmy(today()).replace(/\D/g, '').slice(0, 4));
      expect(os.num(head(row!, /^total\s*qty/i)), 'Total Qty 10 (5 + 5)').toBe(10);
      // new barcodes: the opened order shows a barcode on each variant row
      await app.click(`xpath=(//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${no}"]]//div[@col-id])[1]`, { note: `Open order ${no}` });
      await app.sleep(3);
      const g = await osr.readGrid(app, 'page');
      await app.note(`Opened order: ${JSON.stringify(g.rows).slice(0, 1000)}`);
      for (const v of VARIANTS) {
        const r = g.rows.find((x) => Object.values(x).includes(v.color) && Object.values(x).includes(v.size));
        expect(r, `${v.size}/${v.color} row in the order`).toBeTruthy();
        expect(Object.values(r!).some((x) => /^\d{6,}$/.test(x.trim())), `new barcode generated for ${v.size}/${v.color}`).toBe(true);
      }
      await app.screenshot('TC_GARM_102_list');
    });
  } finally {
    await app.cleanup(async () => {
      await bc.closeWindows(app);
      await os.home(app);
    });
  }
});
