// TC_CACC_068: GSTR-1 B2CS sheet taxable equals the B2C portion of HSN summary (MB fix)   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no robot steps) + backend/config/case_details.json
// (the sheet steps below, word for word). KB: jira MBC-13316 (HSN and B2CS sheet taxable differed in the Excel),
// careportal 298302 (GSTR 1 Returns window with Excel / JSON), jira MBC-2215 (HSN summary split into B2B and B2C sheets).
// Screen facts: GSTR-1 route /report/gst/gstr1, Alt+D "Date Filter" (#fromDateFilter/#toDateFilter/#btn-Ok), bottom
// button #btn-GSTR1 Returns -> popup with Excel / JSON buttons (gst/TC_CACC_067, TC_GST_024).
// UNVERIFIED (never seen live): the Excel of the "GSTR1 Returns" popup is assumed to be the GST offline-tool workbook
// (.xlsx) with the sheets b2b, b2cs and hsn(b2c) (names matched loosely), each with a "Taxable Value" heading row.
// Test data the script makes itself (fresh names per run), all today:
//   - QA_B2C_068_<time>: NEW unregistered debtor (no GSTIN, the company's state) -> a B2C sale bill with QA_Item_GST12
//     (12%) Qty 1 and QA_Item_GST5 (5%) Qty 1 at their default rates (the sheet's QA_Party_Debtor).
//   - QA_B2B_068_<time>: NEW debtor made Registered with a format-valid TEST GSTIN of its own state (testData
//     ensureSupplierGstin, fresh PAN) -> a B2B sale bill with QA_Item_GST12 Qty 1 and QA_Item_GST5 Qty 1 (the sheet's
//     QA_Party_Registered).
// Expected figures are read from the file itself (B2CS total vs HSN B2C total) and from the screen; this run's bills only
// prove the month has both kinds of sale. Company: QA GST Billing General (os.COMPANY, the sheet's company).
// GST safety: the Excel is only DOWNLOADED to the test output folder; nothing is filed, uploaded or sent to the GST
// portal / GSTN / IRP / e-way bill system: every such request (and any OTP request) is ABORTED and must be none.
// Destructive: creates 2 customers and 2 sale bills in the QA company; the bills are DELETED at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'fs';
import * as zlib from 'zlib';
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as td from '../../lib/testData';

const COMPANY = os.COMPANY;
const ITEMS: [string, number][] = [['QA_Item_GST12', 12], ['QA_Item_GST5', 5]];
const MODAL = 'ngb-modal-window';
const GST_FILING = /(gst\.gov\.in|gstsystem|\.nic\.in|gstn|einvoice|e-invoice|ewaybill|eway|[/_.=-](irp|irn|ewb|otp)(?![a-z])|(?:^|[/_.=-])(?:generate|send|request|verify)[_-]?otp|gstr\w{0,10}[/_-]?(upload|submit|filing|fileReturn|send)|(upload|submit|filing|send)\w{0,10}gstr)/i;
const EXCEL_BTN = `xpath=//${MODAL}//*[self::button or self::a][normalize-space()="Excel"]`;

const pad = (n: number) => String(n).padStart(2, '0');
const r2 = (n: number) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- local helpers

/** Line `i` of the open bill: `item` (its M.R.P lot when the lot window opens), `qty` at the item's default rate.
 *  Returns the rate on the line. */
async function itemLine(app: App, i: number, item: string, qty: number): Promise<number> {
  await app.press('Space', { target: `#txt-itemLinkID-${i}`, optional: true, unlessText: 'Select Item', note: `Open Select Item on line ${i + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2.5);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'M.R.P lot window: take the lot' });
    await app.sleep(1.5);
  }
  await app.assertVisible(`xpath=//div[@row-index="${i}"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line ${i + 1} is ${item}` });
  await app.press('Control+a', { target: `#txt-quantity-${i}` });
  await app.fill(`#txt-quantity-${i}`, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: `#txt-quantity-${i}` });
  await app.sleep(1);
  const rate = os.num(await app.page.locator(`#txt-salePurchaseRate-${i}`).first().inputValue().catch(() => ''));
  await app.press('Enter', { target: `#txt-salePurchaseRate-${i}`, note: `Rate stays ${rate}` });
  await app.sleep(1);
  await app.press('Enter', { target: `#txt-discount1-${i}`, optional: true, note: 'Disc %: Enter (next line)' });
  await app.sleep(2);
  expect(rate, `${item} has a default sale rate`).toBeGreaterThan(0);
  return rate;
}

/** One credit sale bill to `party` with every item of ITEMS, Qty 1 each. Returns its number and taxable value. */
async function saleBill(app: App, party: string): Promise<{ no: string; taxable: number }> {
  await os.newSaleBill(app);
  await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party Name is ${party}` });
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  expect(no, 'the new bill shows a Bill No.').toBeTruthy();
  let taxable = 0;
  let tax = 0;
  for (const [i, [item, gst]] of ITEMS.entries()) {
    const rate = await itemLine(app, i, item, 1);
    taxable = r2(taxable + rate);
    tax = r2(tax + 2 * Math.round(rate * gst / 2) / 100);
  }
  await app.assertVisible(`xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"${(taxable + tax).toFixed(2)}")]`,
    { note: `Invoice Value ${(taxable + tax).toFixed(2)} (taxable ${taxable.toFixed(2)} + GST ${tax.toFixed(2)})` });
  await os.saveBill(app);
  await app.note(`Bill ${no} to ${party}: taxable ${taxable.toFixed(2)}, GST ${tax.toFixed(2)}`);
  return { no, taxable };
}

/** Every row of the GSTR-1 grid (scroll down and right, merge by row-index), as gst/TC_GST_024. */
async function readGrid(page: Page): Promise<Record<string, string>[]> {
  const got = new Map<number, Record<string, string>>();
  const grab = async () => {
    const part = await page.evaluate(() => {
      const out: [number, string, string][] = [];
      document.querySelectorAll('.ag-root [role="row"][row-index]').forEach((r) => {
        const i = Number(r.getAttribute('row-index'));
        r.querySelectorAll('[col-id]').forEach((c) => out.push([i, c.getAttribute('col-id') || '', (c as HTMLElement).innerText.trim()]));
      });
      return out;
    });
    for (const [i, col, txt] of part) {
      const row = got.get(i) ?? {};
      if (txt || !(col in row)) row[col] = txt;
      got.set(i, row);
    }
  };
  const V = '.ag-root .ag-body-viewport';
  const H = '.ag-root .ag-center-cols-viewport, .ag-root .ag-body-horizontal-scroll-viewport';
  const height = await page.evaluate((s) => (document.querySelector(s) as HTMLElement | null)?.scrollHeight ?? 0, V);
  for (let top = 0; top <= height + 300; top += 300) {
    await page.evaluate(([s, t]) => { const el = document.querySelector(s as string) as HTMLElement | null; if (el) el.scrollTop = t as number; }, [V, top] as [string, number]);
    for (const left of [0, 600, -1]) {
      await page.evaluate(([s, l]) => document.querySelectorAll(s as string).forEach((e) => {
        (e as HTMLElement).scrollLeft = l === -1 ? (e as HTMLElement).scrollWidth : (l as number);
      }), [H, left] as [string, number]);
      await page.waitForTimeout(250);
      await grab();
    }
  }
  await page.evaluate((s) => { const el = document.querySelector(s) as HTMLElement | null; if (el) el.scrollTop = 0; }, V);
  return [...got.entries()].sort((a, b) => a[0] - b[0]).map(([, cells]) => cells);
}

/** The parts of an .xlsx (zip). */
function unzip(buf: Buffer): Record<string, Buffer> {
  const out: Record<string, Buffer> = {};
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) return out;
  let p = buf.readUInt32LE(e + 16);
  for (let i = 0, n = buf.readUInt16LE(e + 10); i < n; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const skip = nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    out[name] = method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data);
    p += 46 + skip;
  }
  return out;
}

const unxml = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Column index of a cell reference ('E12' -> 4). */
const colIndex = (ref: string) => [...(ref.match(/^[A-Z]+/)?.[0] ?? 'A')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

/** Every sheet of the workbook by name, as rows of cells (cells placed by their column; empty cells are ''). Reads an
 *  .xlsx, or a SpreadsheetML (XML) workbook. */
function workbook(file: string): Record<string, string[][]> {
  const buf = fs.readFileSync(file);
  const out: Record<string, string[][]> = {};
  if (buf.length >= 4 && buf.readUInt32LE(0) === 0x04034b50) {
    const z = unzip(buf);
    const shared = [...(z['xl/sharedStrings.xml']?.toString('utf8') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => unxml(m[1]));
    const rels: Record<string, string> = {};
    for (const m of (z['xl/_rels/workbook.xml.rels']?.toString('utf8') ?? '').matchAll(/<Relationship\b[^>]*>/g)) {
      const id = /Id="([^"]+)"/.exec(m[0])?.[1];
      const target = /Target="([^"]+)"/.exec(m[0])?.[1];
      if (id && target) rels[id] = target.replace(/^\/?(xl\/)?/, 'xl/');
    }
    for (const m of (z['xl/workbook.xml']?.toString('utf8') ?? '').matchAll(/<sheet\b[^>]*>/g)) {
      const name = unxml(/name="([^"]+)"/.exec(m[0])?.[1] ?? '');
      const rid = /r:id="([^"]+)"/.exec(m[0])?.[1] ?? '';
      const xml = z[rels[rid]]?.toString('utf8') ?? '';
      const rows: string[][] = [];
      for (const r of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
        const cells: string[] = [];
        for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const ref = /r="([A-Z]+\d+)"/.exec(c[1])?.[1];
          const v = /<v>([\s\S]*?)<\/v>/.exec(c[2] ?? '')?.[1];
          const text = /t="s"/.test(c[1]) ? shared[Number(v)] ?? '' : v !== undefined ? unxml(v) : unxml(c[2] ?? '');
          const at = ref ? colIndex(ref) : cells.length;
          while (cells.length < at) cells.push('');
          cells[at] = text;
        }
        rows.push(cells);
      }
      out[name] = rows;
    }
    return out;
  }
  const text = buf.toString('utf8');
  for (const w of text.matchAll(/<(?:ss:)?Worksheet\b[^>]*?(?:ss:)?Name="([^"]+)"[^>]*>([\s\S]*?)<\/(?:ss:)?Worksheet>/g)) {
    out[unxml(w[1])] = [...w[2].matchAll(/<(?:ss:)?Row[^>]*>([\s\S]*?)<\/(?:ss:)?Row>/g)]
      .map((r) => [...r[1].matchAll(/<(?:ss:)?Cell[^>]*>([\s\S]*?)<\/(?:ss:)?Cell>/g)].map((c) => unxml(c[1])));
  }
  return out;
}

/** The sheet whose name matches `re` (must be there). */
function sheetOf(book: Record<string, string[][]>, re: RegExp, what: string): string[][] {
  const name = Object.keys(book).find((n) => re.test(n.trim()));
  expect(name, `the Excel has the ${what} sheet (sheets: ${Object.keys(book).join(', ')})`).toBeTruthy();
  return book[name!];
}

/** Total of the "Taxable Value" column of the data table of a sheet: the LAST heading row with a cell that is exactly
 *  "Taxable Value" (the offline-tool sheets carry a summary block above it), summed down to the end of the sheet. */
function taxableTotal(rows: string[][], what: string): number {
  let head = -1;
  let col = -1;
  rows.forEach((r, i) => {
    const c = r.findIndex((x) => /^taxable\s*value$/i.test(x.trim()));
    if (c >= 0) { head = i; col = c; }
  });
  expect(head, `the ${what} sheet has a "Taxable Value" column`).toBeGreaterThanOrEqual(0);
  let sum = 0;
  for (const r of rows.slice(head + 1)) {
    const v = (r[col] ?? '').replace(/,/g, '').trim();
    if (/^-?\d+(\.\d+)?$/.test(v)) sum += Number(v);
  }
  return r2(sum);
}

// ---------------------------------------------------------------- the test

test('GSTR-1 B2CS sheet taxable equals the B2C portion of HSN summary (MB fix)',
  { tag: ['@TC_CACC_068', '@p2', '@gst', '@gstr1-export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_068', createsData: true });
  const page = app.page;

  const refused: string[] = [];
  const guard = async (route: Route) => {
    const url = route.request().url();
    if (GST_FILING.test(url)) {
      refused.push(`${route.request().method()} ${url.slice(0, 160)}`);
      await route.abort();
      return;
    }
    await route.fallback();
  };
  await page.route('**/*', guard);

  const now = new Date();
  const mm = now.getMonth() + 1;
  const yyyy = now.getFullYear();
  const from = `01-${pad(mm)}-${yyyy}`;
  const to = `${pad(new Date(yyyy, mm, 0).getDate())}-${pad(mm)}-${yyyy}`;
  const b2cParty = os.freshName('QA_B2C_068');
  const b2bParty = os.freshName('QA_B2B_068');
  const pan = `AAACQ${String(Date.now()).slice(-4)}R`;
  const bills: string[] = [];
  let b2c = { no: '', taxable: 0 };
  let b2b = { no: '', taxable: 0 };
  let screenB2cs = 0;
  let file = '';
  let book: Record<string, string[][]> = {};
  let b2csTotal = 0;

  try {
    await test.step(`Precondition: ${COMPANY}; this month a B2C sale to a NEW unregistered party and a B2B sale to a NEW registered party (test GSTIN), items QA_Item_GST12 and QA_Item_GST5`, async () => {
      await app.useCompany(COMPANY);
      await omore.newParty(app, b2cParty);                               // no GSTIN: unregistered, the company's state
      await omore.newParty(app, b2bParty);
      await td.ensureSupplierGstin(app, b2bParty, 'QA_Supplier', pan);   // Registered + test GSTIN (read back)
      b2c = await saleBill(app, b2cParty);
      bills.push(b2c.no);
      b2b = await saleBill(app, b2bParty);
      bills.push(b2b.no);
    });

    await test.step('1. Open Report > Statutory Report > GSTR-1', async () => {
      await os.home(app);
      await app.goto('/report/gst/gstr1');
      await app.waitText('B2B Invoices');
    });

    await test.step(`2. Set the date to that month and click Ok (${from} to ${to})`, async () => {
      await app.press('Alt+D');
      await app.waitText('Date Filter');
      await app.fill('input#fromDateFilter', from, { insideModal: true, fixedDate: true, note: `From ${from}` });
      await app.fill('input#toDateFilter', to, { insideModal: true, fixedDate: true, note: `To ${to}` });
      await app.click('#btn-Ok', { insideModal: true });
      await app.sleep(4);
      await app.waitText('B2B Invoices');
      const rows = await readGrid(page);
      await app.note(`GSTR-1 ${from}..${to}: ${JSON.stringify(rows)}`.slice(0, 4000));
      const small = rows.find((c) => /B2C\s*\(Small\)/i.test(c.Particulars ?? ''));
      expect(small, 'the GSTR-1 grid has the B2C(Small) row').toBeTruthy();
      screenB2cs = os.num(small!.TaxableValue);
      expect(screenB2cs, `B2C(Small) holds at least this run's B2C bill (${b2c.taxable.toFixed(2)})`).toBeGreaterThanOrEqual(b2c.taxable);
      await app.screenshot('TC_CACC_068_gstr1');
    });

    await test.step("3. Click 'GSTR 1 Returns' and choose 'Excel'", async () => {
      await app.click('xpath=//*[@id="btn-GSTR1 Returns"]', { note: 'GSTR1 Returns' });
      await app.waitText('GSTR1 Returns');
      const dlP = page.waitForEvent('download', { timeout: 90000 });
      await app.click(EXCEL_BTN, { insideModal: true, note: 'Excel (download only: nothing is filed or uploaded)' });
      const dl = await dlP;
      file = app.testInfo.outputPath(`TC_CACC_068_${dl.suggestedFilename() || 'gstr1.xlsx'}`);
      await dl.saveAs(file);
      await app.note(`downloaded ${dl.suggestedFilename()} -> ${file}`);
      await app.press('Escape', { note: 'Close the GSTR1 Returns popup' });
    });

    await test.step('4. Open the Excel and total the taxable value of the B2CS sheet', async () => {
      book = workbook(file);
      await app.note(`Excel sheets: ${Object.keys(book).join(', ')}`);
      expect(Object.keys(book).length, 'the file opens as a workbook with sheets').toBeGreaterThan(0);
      b2csTotal = taxableTotal(sheetOf(book, /^b2cs\b/i, 'B2CS'), 'B2CS');
      await app.note(`B2CS sheet taxable total ${b2csTotal.toFixed(2)} | screen B2C(Small) ${screenB2cs.toFixed(2)}`);
    });

    await test.step('5. Open the HSN sheet and total the B2C taxable value', async () => {
      // QUESTION: the HSN B2C part is taken as the sheet named like "hsn(b2c)" (MBC-2215 split); never seen live
      const hsnB2c = taxableTotal(sheetOf(book, /^hsn\s*[-_(]?\s*b2c/i, 'HSN B2C'), 'HSN B2C');
      await app.note(`HSN B2C taxable total ${hsnB2c.toFixed(2)}`);
      expect(b2csTotal, `B2CS taxable total = HSN B2C taxable total in the same file (${hsnB2c.toFixed(2)})`).toBe(hsnB2c);
      // B2B invoices are not counted in B2CS: B2CS equals the screen's B2C(Small) row, and this run's B2B bill is in the b2b sheet
      expect(b2csTotal, `B2CS taxable total = the screen's B2C(Small) taxable ${screenB2cs.toFixed(2)} (no B2B bill in it)`).toBe(r2(screenB2cs));
      const b2bRows = sheetOf(book, /^b2b\b/i, 'B2B');
      const mine = b2bRows.find((r) => r.some((c) => c.trim() === b2b.no.trim()));
      expect(mine, `this run's B2B Bill ${b2b.no} is in the b2b sheet, not in B2CS`).toBeTruthy();
      expect(refused, 'nothing was filed, uploaded or sent to the GST portal / GSTN / IRP / e-way bill system, no OTP').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      for (const no of bills) {
        const said = await os.deleteBill(app, no);
        expect(said, `this run's Bill ${no} is deleted`).not.toMatch(/Can't Delete|Cancel Bill|Adjustment Available/i);
      }
      await os.home(app);
    });
    await page.unroute('**/*', guard);
  }
});
