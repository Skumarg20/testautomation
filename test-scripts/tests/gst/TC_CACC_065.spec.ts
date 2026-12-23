// TC_CACC_065: HSN summary shows the real UQC of items sold in units other than PCS (MB-038427)   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no robot steps) + backend/config/case_details.json
// (the sheet steps below, word for word). KB: jira MBC-17241, careportal 308608 (HSN wise GSTR1 Summary: Date -> GST
// Summary -> HSN Summary -> Excel / PDF), careportal 298302 (GSTR-1 GST Summary window: HSN Summary / Tax Summary).
// Screen facts: GSTR-1 route /report/gst/gstr1, Alt+D "Date Filter" (the sheet's 'Date'), button "GST Summary" ->
// "HSN Summary" -> page "HSN/SAC Summary" with grid col-ids HSN, Rate (gst/TC_CACC_063, verified 18-Nov-2026), and
// a[title="Excel"] on that page (TC_CACC_244). Create Item: lookups #unit / #hsn / #taxxCategory picked from their
// suggestion list (inventory/TC_INV_017), new HSN code by "F2 - Create New" -> Create HSN/SAC #inphsncode, #btn-Save
// (masters/TC_MSTR_009), opening stock window #opening / #btnSave (TC_INV_017).
// UNVERIFIED (never seen live): the UQC column of the HSN/SAC Summary grid (found by its heading "UQC"), the unit list
// offering BOX, and the format of the HSN Summary Excel.
// Test data the script makes itself:
//   - item QA_Item_BOX_065_<time>: Unit BOX, its own HSN 99065065 (made once in the HSN/SAC master when missing; only
//     this case's BOX items use it), Tax Category 'GST Sale - 12%', Company Others, M.R.P 120, Sale rate 100, opening
//     stock 10 (so the sale never depends on negative stock). An item with opening stock cannot be deleted: it stays.
//   - customer QA_Cus_065_<time> (new, unregistered) and ONE sale bill today with the BOX item Qty 1 and QA_Item_GST12
//     (Unit PCS, HSN 12345678, TC_CACC_063 / TC_CMAS_063) Qty 1, both at their default rates.
// Company: QA GST Billing General (os.COMPANY, the sheet's company).
// GST safety: the Excel is only DOWNLOADED; nothing is filed, uploaded or sent to the GST portal / GSTN / IRP / e-way
// bill system: every such request (and any OTP request) is ABORTED and must be none.
// Destructive: creates an item (stays), a customer (stays) and a sale bill (DELETED at the end) in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'fs';
import * as zlib from 'zlib';
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

const COMPANY = os.COMPANY;
const PCS_ITEM = 'QA_Item_GST12';
const PCS_HSN = '12345678';
const BOX_HSN = '99065065';
const MODAL = 'ngb-modal-window';
const GST_FILING = /(gst\.gov\.in|gstsystem|\.nic\.in|gstn|einvoice|e-invoice|ewaybill|eway|[/_.=-](irp|irn|ewb|otp)(?![a-z])|(?:^|[/_.=-])(?:generate|send|request|verify)[_-]?otp|gstr\w{0,10}[/_-]?(upload|submit|filing|fileReturn|send)|(upload|submit|filing|send)\w{0,10}gstr)/i;

const pad = (n: number) => String(n).padStart(2, '0');

// ---------------------------------------------------------------- local helpers

/** Pick a Create Item lookup from its suggestion list (inventory/TC_INV_017). */
async function pickOption(app: App, box: string, typed: string, option: string): Promise<void> {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()="${option}"]`, { note: `Pick ${option}` });
  await app.sleep(1);
}

/** Item List > F2: a NEW item with Unit BOX, HSN BOX_HSN (created from the item form when missing), 'GST Sale - 12%',
 *  Company Others, M.R.P 120, Sale rate 100; saved with opening stock 10 in Main Store. */
async function boxItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code (shown by a setting): the name' });
  }
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await pickOption(app, '#unit', 'BOX', 'BOX');
  await app.assertValue('#unit', 'BOX', { note: 'Unit BOX' });
  // HSN: the code is typed; an unknown code offers "F2 - Create New" (masters/TC_MSTR_009), a known one is picked
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Control+a', { target: '#hsn' });
  await app.fill('#hsn', BOX_HSN, { note: `HSN ${BOX_HSN}` });
  await app.sleep(2.5);
  const known = app.page.locator(`xpath=//*[@role="option"][normalize-space()="${BOX_HSN}"]`).first();
  if (await known.isVisible().catch(() => false)) {
    await known.click();
  } else {
    await app.assertVisible('xpath=//*[normalize-space()="F2 - Create New"]', { note: `HSN ${BOX_HSN} is new: F2 - Create New offered` });
    await app.press('F2', { note: 'Create HSN/SAC' });
    await app.waitText('Create HSN/SAC');
    await app.assertValue('#inphsncode', BOX_HSN, { note: 'Code carried into Create HSN/SAC' });
    await app.fill('#inphsnname', 'QA BOX goods TC_CACC_065', { insideModal: true, optional: true, note: 'HSN/SAC Name' });
    await app.click('#btn-Save', { insideModal: true, note: 'Save the HSN/SAC' });
    await app.sleep(3);
  }
  await app.assertValue('#hsn', BOX_HSN, { note: `HSN ${BOX_HSN}` });
  await pickOption(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.fill('#txtcompName', 'Others', { note: 'Company Others' });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="Others"]`, { insideModal: true });
  await app.sleep(2);
  await app.fill('#txtmrp', 120, { note: 'M.R.P 120' });
  await app.fill('#txtratea', 100, { note: 'Sale rate 100' });
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 (Save)' });
  await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
  await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening' });
  await app.waitText('Opening Qty');
  await app.sleep(1.5);
  await app.fill('#opening', 10, { insideModal: true, note: 'Opening Qty. 10' });
  await app.click(`${MODAL} #btnSave >> visible=true`, { insideModal: true, note: 'Save (Opening)' });
  await app.sleep(3);
  expect(await toasts(), `opening 10 of ${name}: 'Stock Updated Successfully'`).toMatch(/Stock Updated Successfully/i);
  await os.home(app);
}

/** Line `i` of the open bill: `item` (its M.R.P lot when the lot window opens), Qty `qty` at its default rate. */
async function itemLine(app: App, i: number, item: string, qty: number): Promise<void> {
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
  await app.press('Enter', { target: `#txt-salePurchaseRate-${i}`, note: 'Rate: the default' });
  await app.sleep(1);
  await app.press('Enter', { target: `#txt-discount1-${i}`, optional: true, note: 'Disc %: Enter (next line)' });
  await app.sleep(2);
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

/** Rows (cells as text) of a downloaded export: .xlsx (all sheets), SpreadsheetML / HTML table (.xls), or CSV. */
function fileRows(file: string): string[][] {
  const buf = fs.readFileSync(file);
  if (buf.length >= 4 && buf.readUInt32LE(0) === 0x04034b50) {
    const z = unzip(buf);
    const shared = [...(z['xl/sharedStrings.xml']?.toString('utf8') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => unxml(m[1]));
    const rows: string[][] = [];
    for (const sheet of Object.keys(z).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()) {
      for (const r of (z[sheet].toString('utf8')).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
        const cells: string[] = [];
        for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const v = /<v>([\s\S]*?)<\/v>/.exec(c[2] ?? '')?.[1];
          cells.push(/t="s"/.test(c[1]) ? shared[Number(v)] ?? '' : v !== undefined ? unxml(v) : unxml(c[2] ?? ''));
        }
        rows.push(cells);
      }
    }
    return rows;
  }
  const text = buf.toString('utf8');
  if (/<tr[\s>]/i.test(text)) {
    return [...text.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => unxml(c[1])));
  }
  if (/<Row[\s>]/.test(text)) {
    return [...text.matchAll(/<Row[^>]*>([\s\S]*?)<\/Row>/g)].map((r) => [...r[1].matchAll(/<Cell[^>]*>([\s\S]*?)<\/Cell>/g)].map((c) => unxml(c[1])));
  }
  return text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(/\t|,/).map((c) => c.replace(/^"|"$/g, '').trim()));
}

interface HsnRow { hsn: string; rate: string; uqc: string }

/** The HSN/SAC Summary grid: HSN, Rate and the UQC column (found by its heading text "UQC"). ag-grid draws only the
 *  columns in view: the grid is scrolled right in steps and the cells are merged by row-index. */
async function hsnRows(app: App): Promise<{ uqcCol: string; rows: HsnRow[] }> {
  const page = app.page;
  const H = '.ag-root .ag-center-cols-viewport, .ag-root .ag-body-horizontal-scroll-viewport, .ag-root .ag-header-viewport';
  let uqcCol = '';
  const byIdx = new Map<string, Record<string, string>>();
  for (const left of [0, 400, 800, 1200, -1]) {
    await page.evaluate(([s, l]) => document.querySelectorAll(s as string).forEach((e) => {
      (e as HTMLElement).scrollLeft = l === -1 ? (e as HTMLElement).scrollWidth : (l as number);
    }), [H, left] as [string, number]);
    await page.waitForTimeout(300);
    const part = await page.evaluate(() => {
      const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /UQC/i.test((h as HTMLElement).innerText));
      const cells: [string, string, string][] = [];
      document.querySelectorAll('.ag-root [role="row"][row-index]').forEach((r) => {
        if (r.closest('.ag-header')) return;
        r.querySelectorAll('[col-id]').forEach((c) => cells.push([r.getAttribute('row-index')!, c.getAttribute('col-id')!, (c as HTMLElement).innerText.trim()]));
      });
      return { col: head?.getAttribute('col-id') ?? '', cells };
    });
    if (part.col) uqcCol = part.col;
    for (const [k, col, t] of part.cells) {
      const row = byIdx.get(k) ?? {};
      if (t) row[col] = t;
      byIdx.set(k, row);
    }
  }
  await page.evaluate((s) => document.querySelectorAll(s).forEach((e) => { (e as HTMLElement).scrollLeft = 0; }), H);
  const rows = [...byIdx.values()].filter((c) => (c.HSN ?? '').trim())
    .map((c) => ({ hsn: (c.HSN ?? '').trim(), rate: (c.Rate ?? '').trim(), uqc: uqcCol ? (c[uqcCol] ?? '').trim() : '' }));
  return { uqcCol, rows };
}

// ---------------------------------------------------------------- the test

test('HSN summary shows the real UQC of items sold in units other than PCS (MB-038427)',
  { tag: ['@TC_CACC_065', '@p2', '@gst', '@hsn'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_065', createsData: true });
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
  const boxName = os.freshName('QA_Item_BOX_065');
  const party = os.freshName('QA_Cus_065');
  let bill = '';
  let boxUqc = '';
  let pcsUqc = '';

  try {
    await test.step(`Precondition: ${COMPANY}; a NEW item ${boxName} (Unit BOX, HSN ${BOX_HSN}) and ${PCS_ITEM} (Unit PCS, HSN ${PCS_HSN}); one sale bill this month with both`, async () => {
      await app.useCompany(COMPANY);
      await boxItem(app, boxName);
      await omore.newParty(app, party);
      await os.newSaleBill(app);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party Name is ${party}` });
      bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
      expect(bill, 'the new bill shows a Bill No.').toBeTruthy();
      await itemLine(app, 0, boxName, 1);
      await itemLine(app, 1, PCS_ITEM, 1);
      await os.saveBill(app);
    });

    await test.step('1. Open Report > Statutory Report > GSTR-1', async () => {
      await os.home(app);
      await app.goto('/report/gst/gstr1');
      await app.waitText('B2B Invoices');
    });

    await test.step(`2. Click 'Date' and set From-To to the month of the sale, click Ok (${from} to ${to})`, async () => {
      await app.press('Alt+D', { note: "'Date' (Alt+D)" });
      await app.waitText('Date Filter');
      await app.fill('input#fromDateFilter', from, { insideModal: true, fixedDate: true, note: `From ${from}` });
      await app.fill('input#toDateFilter', to, { insideModal: true, fixedDate: true, note: `To ${to}` });
      await app.click('#btn-Ok', { insideModal: true });
      await app.sleep(4);
      await app.waitText('B2B Invoices');
    });

    await test.step("3. Click 'GST Summary', then 'HSN Summary'", async () => {
      await app.click('xpath=//button[normalize-space()="GST Summary"]');
      await app.waitText('HSN Summary');
      await app.clickText('HSN Summary', { insideModal: true });
      await app.waitText('HSN/SAC Summary');
      await app.sleep(3);
    });

    await test.step('4. Read the UQC column of both HSN rows', async () => {
      const { uqcCol, rows } = await hsnRows(app);
      await app.note(`HSN/SAC Summary (UQC col-id '${uqcCol}'): ${JSON.stringify(rows)}`);
      await app.screenshot('TC_CACC_065_hsn');
      expect(uqcCol, 'the HSN/SAC Summary has a UQC column').not.toBe('');
      const box = rows.find((r) => r.hsn === BOX_HSN);
      expect(box, `the HSN/SAC Summary has the row of HSN ${BOX_HSN} (the BOX item)`).toBeTruthy();
      const pcs = rows.find((r) => r.hsn === PCS_HSN && /^12(\.00)?$/.test(r.rate));
      expect(pcs, `the HSN/SAC Summary has the row of HSN ${PCS_HSN} at 12% (${PCS_ITEM})`).toBeTruthy();
      boxUqc = box!.uqc;
      pcsUqc = pcs!.uqc;
      expect(boxUqc, "the BOX item's HSN row shows its own UQC (e.g. BOX-BOX)").toMatch(/^BOX\b/i);
      expect(pcsUqc, 'the PCS item shows PCS-PIECES').toMatch(/^PCS\s*-\s*PIECES$/i);
      expect(rows.every((r) => /PCS\s*-\s*PIECES/i.test(r.uqc)), 'not every row is PCS-PIECES').toBe(false);
    });

    await test.step("5. Click 'Excel' and check the UQC column in the file", async () => {
      const dlP = page.waitForEvent('download', { timeout: 60000 });
      await app.click('xpath=//a[@title="Excel"]', { note: 'Excel' });
      const dl = await dlP;
      const file = app.testInfo.outputPath(`TC_CACC_065_${dl.suggestedFilename() || 'hsn.xls'}`);
      await dl.saveAs(file);
      await app.note(`downloaded ${dl.suggestedFilename()} -> ${file}`);
      const rows = fileRows(file);
      const boxLine = rows.find((r) => r.some((c) => c.trim() === BOX_HSN));
      expect(boxLine, `the Excel has the row of HSN ${BOX_HSN}`).toBeTruthy();
      expect(boxLine!.map((c) => c.trim()), `Excel: HSN ${BOX_HSN} shows the same UQC as the screen (${boxUqc})`).toContain(boxUqc);
      const pcsLine = rows.find((r) => r.some((c) => c.trim() === PCS_HSN) && r.some((c) => /^12(\.00?)?$/.test(c.trim())));
      expect(pcsLine, `the Excel has the row of HSN ${PCS_HSN} at 12%`).toBeTruthy();
      expect(pcsLine!.map((c) => c.trim()), `Excel: HSN ${PCS_HSN} shows the same UQC as the screen (${pcsUqc})`).toContain(pcsUqc);
      expect(refused, 'nothing was filed, uploaded or sent to the GST portal / GSTN / IRP / e-way bill system, no OTP').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      if (bill) {
        const said = await os.deleteBill(app, bill);
        expect(said, `this run's Bill ${bill} is deleted`).not.toMatch(/Can't Delete|Cancel Bill|Adjustment Available/i);
      }
      await os.home(app);
    });
    await page.unroute('**/*', guard);
  }
});
