// TC_GARM_103: Barcode Generation list shows Order No, Date, Total Qty and opens an order read-only   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: its own generation order QABG<ddHHmmss> of QA_Shirt S/Black 5 and M/Red 5 (the
//   order of TC_GARM_102, made with the same steps) - it does not depend on a TC_GARM_102 run.
// Settings: Parameters wise Inventory = Yes is ensured (fixture puts it back); 'BarCode Generate' only checked; the
//   Barcode Management settings (one-way) are not touched.
// Read-only: the list's action cell is view-only (code KB barcode-components-analysis.md 5.2: isView 1, isdelete 0,
//   isedit 0); the opened order (isview) must not take a changed qty. TODO live: the qty cell of the opened order is found
//   by its header text (Qty).
// Destructive: the order and its barcodes stay in QA Garment (no delete exists for an order).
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

test('Barcode Generation list shows Order No, Date, Total Qty and opens an order read-only',
  { tag: ['@TC_GARM_103', '@p3', '@inventory', '@barcode-generation'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_103', createsData: true });
  const no = os.freshName('QABG').replace(/_/g, '');
  const rowX = `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${no}"]]`;

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(bc.GARMENT);
      await app.ensureSetting('Parameters wise Inventory = Yes');
      await app.assertSetting('BarCode Generate = Yes');
      await bgOrder(app, no);   // test data: the order of TC_GARM_102
    });

    await test.step('2. Open Purchase > BarCode Generation (list)', async () => {
      await bgList(app);
    });

    await test.step('3. Find the order row and read Order No, Order Date, Total Qty', async () => {
      const row = await bgRow(app, no);
      bc.guard(app);
      expect(row, `row listed with Order No ${no}`).toBeTruthy();
      expect(head(row!, /^order\s*date/i).replace(/\D/g, ''), 'Order Date = today').toContain(dmy(today()).replace(/\D/g, '').slice(0, 4));
      expect(os.num(head(row!, /^total\s*qty/i)), 'Total Qty 10').toBe(10);
      const actions = await app.page.locator(`xpath=${rowX}//*[contains(translate(@title,"EDITLD","editld"),"edit") or contains(translate(@title,"EDITLD","editld"),"delete") or contains(@id,"Griddeletetbtn") or contains(@id,"Grideditbtn")]`).count();
      expect(actions, 'no edit or delete action on the row').toBe(0);
    });

    await test.step('4. Click the row / view action', async () => {
      await app.click(`xpath=(${rowX}//div[@col-id])[1]`, { note: `Open order ${no}` });
      await app.sleep(3);
      await app.assertVisible(ORDER_NO, { note: 'the order opens' });
      await app.assertValue(ORDER_NO, no, { note: `it is order ${no}` });
    });

    await test.step('5. Try to change a qty in the opened order', async () => {
      bc.guard(app);
      const g = await osr.readGrid(app, 'page');
      await app.note(`Opened order rows: ${JSON.stringify(g.rows).slice(0, 1000)}`);
      for (const v of VARIANTS) {
        const r = g.rows.find((x) => Object.values(x).includes(v.color) && Object.values(x).includes(v.size));
        expect(r, `variant ${v.size}/${v.color} in the order`).toBeTruthy();
        expect(os.num(head(r!, /^qty|quantity/i)), `${v.size}/${v.color} qty 5`).toBe(5);
      }
      // try to change the first qty: click, double click, type 9, Enter
      const qtyCol = await app.page.evaluate(() => {
        const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((e) => !e.closest('ngb-modal-window') && /^(qty|quantity)/i.test(((e as HTMLElement).innerText || '').trim()));
        return h ? h.getAttribute('col-id') : '';
      });
      expect(qtyCol, 'the opened order has a Qty column').toBeTruthy();
      const cell = `xpath=(//div[@role="row"][@row-index="0"][not(ancestor::ngb-modal-window)]//div[@col-id="${qtyCol}"])[last()]`;
      await app.click(cell, { note: 'Qty of row 1' });
      await app.dblclick(cell, { note: 'try to edit the qty' });
      await app.sleep(1);
      const editor = await app.page.locator(`${cell}//input`).count().catch(() => 0);
      await app.press('9', { note: 'type 9' });
      await app.press('Enter');
      await app.sleep(1);
      expect(editor, 'read-only: no editor opens on the qty').toBe(0);
      const after = await osr.readGrid(app, 'page');
      const r0 = after.rows.find((x) => Object.values(x).includes(VARIANTS[0].color) && Object.values(x).includes(VARIANTS[0].size));
      expect(os.num(head(r0 ?? {}, /^qty|quantity/i)), 'the qty is unchanged (5)').toBe(5);
      await app.screenshot('TC_GARM_103');
    });

    await test.step('6. Close with Esc', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
      await bgList(app);
      const row = await bgRow(app, no);
      if (!app.failed) expect(os.num(head(row ?? {}, /^total\s*qty/i)), 'Nothing changes: Total Qty still 10').toBe(10);
    });
  } finally {
    await app.cleanup(async () => {
      await bc.closeWindows(app);
      await os.home(app);
    });
  }
});
