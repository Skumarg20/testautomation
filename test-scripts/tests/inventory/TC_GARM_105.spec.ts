// TC_GARM_105: Barcode Generation 'Export' button exports the order (suspected wrong endpoint)   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: its own generation order QABG<ddHHmmss> of QA_Shirt S/Black 5 and M/Red 5 (same
//   steps as TC_GARM_102), so the list has at least one known order.
// Settings: Parameters wise Inventory = Yes is ensured (fixture puts it back); 'BarCode Generate' only checked; the
//   Barcode Management settings (one-way) are not touched.
// Expected (sheet): the file contains the barcode generation orders; if it contains sale / purchase bills instead, that
//   is the defect the case looks for (KB: Export wired to the sale/purchase export endpoint) - the test then FAILS.
// The file is read without an Excel library (an .xlsx is a zip of XML parts, as masters/TC_CMAS_132); a .csv / text file
//   is read as text. TODO live: the Export button (title / text 'Export', as TC_CMAS_132) and the file type.
// Destructive: the order and its barcodes stay in QA Garment; the file goes to the test's folder.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as zlib from 'node:zlib';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';

const EXPORT = 'xpath=(//*[@title="Export" or @ngbtooltip="Export" or @mattooltip="Export" or @aria-label="Export" or (self::button and contains(normalize-space(.),"Export"))][not(ancestor::ngb-modal-window)])[1]';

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

// ---------------------------------------------------------------- local steps: reading the exported file
/** The XML parts of an .xlsx (zip): { 'xl/worksheets/sheet1.xml': '<...>' }. */
function unzipXml(buf: Buffer): Record<string, string> {
  const out: Record<string, string> = {};
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return out;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count && buf.readUInt32LE(p) === 0x02014b50; i++) {
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const xlen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + csize);
    if (name.endsWith('.xml')) out[name] = (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

const unxml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** Rows of the first worksheet as text cells. */
function sheetRows(parts: Record<string, string>): string[][] {
  const shared = [...(parts['xl/sharedStrings.xml'] ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)]
    .map((m) => unxml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')));
  const sheet = Object.keys(parts).filter((n) => /^xl\/worksheets\/sheet\d*\.xml$/.test(n)).sort()[0];
  if (!sheet) return [];
  return [...parts[sheet].matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) =>
    [...r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map((c) => {
      const type = (/\bt="([^"]+)"/.exec(c[1]) || [])[1];
      const body = c[2] ?? '';
      if (type === 'inlineStr') return unxml([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join(''));
      const v = (/<v>([\s\S]*?)<\/v>/.exec(body) || [])[1] ?? '';
      return type === 's' ? shared[Number(v)] ?? '' : unxml(v);
    }));
}

/** Rows of the exported file: an .xlsx through its XML parts, anything else as text lines split on , ; or tab. */
function fileRows(file: string): string[][] {
  const buf = fs.readFileSync(file);
  if (buf.readUInt32LE(0) === 0x04034b50) return sheetRows(unzipXml(buf));
  return buf.toString('utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(/[,;\t]/).map((c) => c.replace(/^"|"$/g, '').trim()));
}

test("Barcode Generation 'Export' button exports the order (suspected wrong endpoint)",
  { tag: ['@TC_GARM_105', '@p3', '@inventory', '@barcode-generation', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_105', createsData: true });
  const no = os.freshName('QABG').replace(/_/g, '');
  let listRows: osr.GridRow[] = [];
  let rows: string[][] = [];

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(bc.GARMENT);
      await app.ensureSetting('Parameters wise Inventory = Yes');
      await app.assertSetting('BarCode Generate = Yes');
      await bgOrder(app, no);   // test data: at least one barcode generation order
    });

    await test.step('2. Open Purchase > BarCode Generation (list)', async () => {
      await bgList(app);
      if (!app.failed) listRows = (await osr.readGrid(app, 'page')).rows.filter((r) => head(r, /^order\s*no/i));
      if (!app.failed) expect(listRows.some((r) => head(r, /^order\s*no/i) === no), `order ${no} is in the list`).toBe(true);
    });

    await test.step('3. Click Export', async () => {
      await app.download(EXPORT, { note: 'Export' });
    });

    await test.step('4. Open the downloaded file', async () => {
      bc.guard(app);
      const file = String(app.vars.download ?? '');
      expect(file && fs.existsSync(file), 'a file was downloaded').toBeTruthy();
      rows = fileRows(file);
      await app.note(`Exported file ${file}: ${rows.length} rows; first: ${JSON.stringify(rows.slice(0, 4))}`);
    });

    await test.step('5. Compare its rows with the list (Order No, Order Date, Total Qty)', async () => {
      bc.guard(app);
      const text = rows.map((r) => r.join(' | ')).join('\n');
      expect(text, 'the file is not a sale / purchase bill export (defect: export wired to the wrong endpoint)').not.toMatch(/Bill\s*No|Invoice\s*No|Party\s*Name|Supplier/i);
      const mine = rows.find((r) => r.some((c) => c.trim() === no));
      expect(mine, `The file contains the barcode generation orders: order ${no} is in it`).toBeTruthy();
      expect(mine!.some((c) => os.num(c) === 10 && /^\s*10(\.0+)?\s*$/.test(c)), `order ${no} has Total Qty 10 in the file`).toBe(true);
      for (const r of listRows) {
        const o = head(r, /^order\s*no/i);
        expect(rows.some((x) => x.some((c) => c.trim() === o)), `list order ${o} is in the file`).toBe(true);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await bc.closeWindows(app);
      await os.home(app);
    });
  }
});
