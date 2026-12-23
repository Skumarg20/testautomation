// TC_GST_032: Credit/Debit note rows after a sale return   (P2)
// Source: test-cases/library/gst.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps below,
// word for word). Screen facts: GSTR-1 route /report/gst/gstr1, Alt+D "Date Filter" #fromDateFilter/#toDateFilter/#btn-Ok,
// grid col-ids Particulars, Vouchers, TaxableValue, IntegratedTax, CentralTax, StateTax (gst/TC_GST_024, TC_CACC_061:
// a row selected + Enter opens its bill-wise detail with "Receiver Name"); Sale > Return flow as lib/outstandingSteps
// saleReturn ("Returns of Bills" closed = return without a bill, "Allow Without Bill No.?" Yes, Mode Of Payment SAVE,
// 'Sale Return Credit Note Saved Successfully'); GSTR-1 Excel = a[title="Excel"] (TC_GST_019).
// UNVERIFIED (never seen live): the exact row texts "Credit/Debit Notes(Registered) - 9B" / "(Unregistered) - 9B", the 9B
// detail columns, the format of the GSTR-1 Excel file (TC_GST_019 says an HTML table .xls), and the Create Ledger State
// box (#ddlStateLinkID, masters/TC_CSAL_017) inside the Select Party "Create Ledger" window.
// Test data the script makes itself (fresh names per run):
//   - QA_Cus_GST_032_<time>: NEW Sundry Debtors customer, made Registered with a format-valid TEST GSTIN of its own state
//     (testData.ensureSupplierGstin, fresh PAN) -> CGST + SGST.
//   - ONE credit sale bill today to it: QA_Item_GST12 (12% GST) Qty 2 at the item's default rate; taxable = 2 x rate.
//   - ONE sale return (credit note, no bill: the sheet's Esc option) of QA_Item_GST12 Qty 1 at the same rate:
//     taxable = rate, CGST = SGST = rate x 6%.
//   - Step 12 (optional in the sheet, done here): QA_Unreg_Inter_032_<time> (no GSTIN, a State other than the company's)
//     and QA_Unreg_Local_032_<time> (no GSTIN, the company's State), one return of Qty 1 each.
// Every expected figure is the baseline read from the screen + the amounts of this run's own documents (never a fixed
// total of existing data).
// Company: the sheet names QA GST Pharma Distribution; the script uses QA GST Billing General (os.COMPANY), where the
// sale-bill / sale-return steps are proven (lib/outstandingSteps, FE_OS_*) and QA_Item_GST12 was sold live (TC_COTH_175).
// QUESTION: is the Pharma Distribution company required for this case?
// GST safety: nothing is filed, uploaded or sent to the GST portal / GSTN / IRP / e-way bill system: every such request
// (and any OTP request) is ABORTED and must be none.
// Destructive: creates 3 customers, 1 sale bill and 3 sale returns in the QA company; the returns and the bill are
// DELETED at the end (the customers stay: masters are not deleted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'fs';
import * as zlib from 'zlib';
import type { Download, Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as td from '../../lib/testData';

const COMPANY = os.COMPANY;   // QA GST Billing General: see the data note at the top
const ITEM = 'QA_Item_GST12';
const GST = 12;
const MODAL = 'ngb-modal-window';
/** Filing / upload / OTP to the GST portal, GSTN, e-invoice IRP or e-way bill system: never allowed in this test. */
const GST_FILING = /(gst\.gov\.in|gstsystem|\.nic\.in|gstn|einvoice|e-invoice|ewaybill|eway|[/_.=-](irp|irn|ewb|otp)(?![a-z])|(?:^|[/_.=-])(?:generate|send|request|verify)[_-]?otp|gstr\w{0,10}[/_-]?(upload|submit|filing|fileReturn|send)|(upload|submit|filing|send)\w{0,10}gstr)/i;
const REG_9B = /Credit\s*\/\s*Debit\s*Notes\s*\(\s*Registered\s*\)/i;
const UNREG_9B = /Credit\s*\/\s*Debit\s*Notes\s*\(\s*Unregistered\s*\)/i;
const SECTION = /B2B Invoices|B2C\s*\(Large\)|B2C\s*\(Small\)|Credit\s*\/\s*Debit|Exports|Tax Liability|Adjustment of Advances|Nil Rated|^Total\b|HSN\/SAC|Document Summary/i;

const pad = (n: number) => String(n).padStart(2, '0');
const r2 = (n: number) => Math.round(n * 100) / 100;
/** Half of the GST of `taxable` (CGST = SGST), rounded to paise. */
const halfTax = (taxable: number) => Math.round(taxable * GST / 2) / 100;
const fullTax = (taxable: number) => Math.round(taxable * GST) / 100;

// ---------------------------------------------------------------- local helpers

/** Line `i` of the open bill / return: `item` (its M.R.P lot when the lot window opens), qty, and `rate` (when
 *  undefined the item's default rate is kept). Returns the rate on the line. */
async function itemLine(app: App, i: number, item: string, qty: number, rate?: number): Promise<number> {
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
  if (rate !== undefined) {
    await app.press('Control+a', { target: `#txt-salePurchaseRate-${i}` });
    await app.fill(`#txt-salePurchaseRate-${i}`, rate, { note: `Rate ${rate}` });
  }
  const used = os.num(await app.page.locator(`#txt-salePurchaseRate-${i}`).first().inputValue().catch(() => ''));
  await app.press('Enter', { target: `#txt-salePurchaseRate-${i}` });
  await app.sleep(1);
  await app.press('Enter', { target: `#txt-discount1-${i}`, optional: true, note: 'Disc %: Enter (next line)' });
  await app.sleep(2);
  await app.note(`line ${i + 1}: ${item} ${qty} x ${used}`);
  return used;
}

/** The Tax Info panel of the open document shows `label` (CGST / SGST / IGST) = `amount`. */
async function taxPanel(app: App, label: string, amount: number): Promise<void> {
  await app.assertVisible(`xpath=//div[normalize-space()="${label}"]/following-sibling::div[1][contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]`,
    { note: `${label} ${amount.toFixed(2)}` });
}

/** F10 until the document is saved or asks something (at most 3 presses). */
async function f10(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    if (await app.page.locator(`${MODAL}:visible`).count()) break;
    await app.press('F10', { note: 'F10 Save' });
    for (let t = 0; t < 12 && !(await app.page.locator(`${MODAL}:visible`).count()); t++) await app.page.waitForTimeout(250);
  }
}

/**
 * Sale > Return (Sale Return Credit Note) > Create for `party`; "Returns of Bills" closed with its close button (the
 * sheet's "press Esc for a return without a bill"); line 1 `item` `qty` x `rate`; the Tax Info panel is checked
 * (CGST + SGST, or IGST when `inter`); F10; Allow Without Bill No.? Yes; Mode Of Payment SAVE (nothing paid).
 * Returns the Cr. Note No. (as lib/outstandingSteps saleReturn, with the 12% item instead of QA_Item_Exempt).
 */
async function saleReturn(app: App, party: string, item: string, qty: number, rate: number, inter: boolean): Promise<string> {
  await os.home(app);
  await app.openScreen('sale_return', { note: 'Sale > Return > + (new Credit Note)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party Name is ${party}` });
  await app.waitText('Returns of Bills');
  // QUESTION: picking the saved bill in "Returns of Bills" was never recorded; the sheet allows Esc (return without a bill)
  await app.click(`xpath=//${MODAL}//button[contains(@class,"close")]`, { insideModal: true, note: 'Returns of Bills: close (return without a bill)' });
  await app.sleep(3);
  await itemLine(app, 0, item, qty, rate);
  const taxable = r2(qty * rate);
  if (inter) {
    await taxPanel(app, 'IGST', fullTax(taxable));
  } else {
    await taxPanel(app, 'CGST', halfTax(taxable));
    await taxPanel(app, 'SGST', halfTax(taxable));
  }
  const no = await app.readValue('[formcontrolname="entryNo"]', 'crNo', { note: 'Cr. Note No.' });
  expect(no, 'the credit note shows its number').toBeTruthy();
  await f10(app);
  if (/Allow Without Bill No/.test(await omore.windowsText(app))) {
    await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Allow Without Bill No.? Yes' });
  }
  for (let t = 0; t < 12 && !/Mode Of Payment/.test(await omore.windowsText(app)); t++) await app.page.waitForTimeout(250);
  if (/Mode Of Payment/.test(await omore.windowsText(app))) {
    await app.click(`xpath=//${MODAL}//button[normalize-space()="SAVE"]`, { insideModal: true, note: 'Mode Of Payment on the return: SAVE, nothing paid' });
  }
  await app.waitText('Sale Return Credit Note Saved Successfully');
  await app.sleep(2);
  await os.home(app);
  return no;
}

/** A NEW unregistered debtor made from the Select Party window of a sale bill (left unsaved), with its State set to a
 *  state other than the company's (the box defaults to the company state, masters/TC_CSAL_017). Returns that state. */
async function newPartyOtherState(app: App, party: string): Promise<string> {
  const page = app.page;
  await os.newSaleBill(app);
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  const home = (await page.locator('#ddlStateLinkID').first().inputValue().catch(() => '')).trim();
  expect(home, 'the State box shows the company state by default').not.toBe('');
  const other = /^delhi$/i.test(home) ? 'Haryana' : 'Delhi';
  const isSelect = await page.locator('#ddlStateLinkID').first().evaluate((e) => e.tagName === 'SELECT').catch(() => false);
  if (isSelect) {
    await app.select('#ddlStateLinkID', other, { insideModal: true, note: `State ${other} (company state ${home})` });
  } else {
    await app.click('#ddlStateLinkID', { insideModal: true });
    await app.press('Control+a', { target: '#ddlStateLinkID' });
    await app.fill('#ddlStateLinkID', other, { insideModal: true, note: `State: type ${other} (company state ${home})` });
    await app.sleep(2);
    await app.click(`xpath=//*[self::li or self::button or self::a or @role="option"][normalize-space()="${other}"]`, { insideModal: true, note: `State ${other}` });
  }
  await app.sleep(1);
  await app.assertValue('#ddlStateLinkID', other, { note: `State = ${other}` });
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, note: 'Mobile No. 1 (mandatory)' });
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);   // closes Create Ledger / Select Party and leaves the empty bill unsaved
  return other;
}

interface GridRow { idx: number; cells: Record<string, string> }
interface Fig { vouchers: number; taxable: number; igst: number; cgst: number; sgst: number }
const ZERO: Fig = { vouchers: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0 };

/** Every row of the GSTR-1 grid (ag-grid draws only what is in view: scroll down and right and merge by row-index). */
async function readGrid(page: Page): Promise<GridRow[]> {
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
    for (const left of [0, 600, 1200, -1]) {
      await page.evaluate(([s, l]) => document.querySelectorAll(s as string).forEach((e) => {
        (e as HTMLElement).scrollLeft = l === -1 ? (e as HTMLElement).scrollWidth : (l as number);
      }), [H, left] as [string, number]);
      await page.waitForTimeout(250);
      await grab();
    }
  }
  await page.evaluate((s) => { const el = document.querySelector(s) as HTMLElement | null; if (el) el.scrollTop = 0; }, V);
  await page.evaluate((s) => document.querySelectorAll(s).forEach((e) => { (e as HTMLElement).scrollLeft = 0; }), H);
  return [...got.entries()].sort((a, b) => a[0] - b[0]).map(([idx, cells]) => ({ idx, cells }));
}

const fig = (c: Record<string, string>): Fig => ({
  vouchers: os.num(c.Vouchers), taxable: os.num(c.TaxableValue), igst: os.num(c.IntegratedTax), cgst: os.num(c.CentralTax), sgst: os.num(c.StateTax),
});
const add = (a: Fig, b: Fig): Fig => ({
  vouchers: a.vouchers + b.vouchers, taxable: r2(a.taxable + b.taxable), igst: r2(a.igst + b.igst), cgst: r2(a.cgst + b.cgst), sgst: r2(a.sgst + b.sgst),
});

/** The row whose Particulars matches `re` (must be there). */
function rowOf(rows: GridRow[], re: RegExp, what: string): GridRow {
  const r = rows.find((x) => re.test(x.cells.Particulars ?? ''));
  expect(r, `the GSTR-1 grid has the ${what} row`).toBeTruthy();
  return r!;
}

/** Figures of a section row; when the heading carries no figures its sub-rows (up to the next section) are added.
 *  QUESTION: whether the 9B / B2B headings hold the figures themselves or only their sub-rows was never seen live. */
function sectionFig(rows: GridRow[], re: RegExp, what: string): Fig {
  const head = rowOf(rows, re, what);
  if ((head.cells.TaxableValue ?? '').trim()) return fig(head.cells);
  let sum = ZERO;
  for (const r of rows.filter((x) => x.idx > head.idx)) {
    if (SECTION.test(r.cells.Particulars ?? '')) break;
    sum = add(sum, fig(r.cells));
  }
  return sum;
}

/** GSTR-1 for `from`..`to` (Alt+D), its grid read. */
async function gstr1(app: App, from: string, to: string): Promise<GridRow[]> {
  await os.home(app);
  await app.goto('/report/gst/gstr1');
  await app.waitText('B2B Invoices');
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', from, { insideModal: true, fixedDate: true, note: `From ${from}` });
  await app.fill('input#toDateFilter', to, { insideModal: true, fixedDate: true, note: `To ${to}` });
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(4);
  await app.assertVisible(`xpath=//*[contains(normalize-space(.),"GSTR-1 ${from}")]`, { note: `Heading GSTR-1 ${from} to ${to}` });
  await app.waitText('B2B Invoices');
  const rows = await readGrid(app.page);
  await app.note(`GSTR-1 ${from}..${to}: ${JSON.stringify(rows.map((r) => r.cells))}`.slice(0, 4000));
  return rows;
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

// ---------------------------------------------------------------- the test

test('Credit/Debit note rows after a sale return',
  { tag: ['@TC_GST_032', '@p2', '@gst', '@gstr1'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_032', createsData: true });
  const page = app.page;

  // GST safety: nothing goes to the GST portal / GSTN / IRP / e-way bill system, and no OTP is requested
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
  const downloads: Download[] = [];
  const onDownload = (d: Download) => { downloads.push(d); };
  page.on('download', onDownload);
  const toasts = os.watchToasts(app);

  const now = new Date();
  const mm = now.getMonth() + 1;
  const yyyy = now.getFullYear();
  const from = `01-${pad(mm)}-${yyyy}`;
  const to = `${pad(new Date(yyyy, mm, 0).getDate())}-${pad(mm)}-${yyyy}`;
  const today = os.todayDash();
  const party = os.freshName('QA_Cus_GST_032');
  const pan = `AAACQ${String(Date.now()).slice(-4)}R`;     // fresh PAN: the party's test GSTIN = <state><pan>1Z<check>
  const interParty = os.freshName('QA_Unreg_Inter_032');
  const localParty = os.freshName('QA_Unreg_Local_032');
  let base = { reg: ZERO, unreg: ZERO, b2b: ZERO };
  let after = { reg: ZERO, unreg: ZERO, b2b: ZERO };
  let rate = 0;
  let billTaxable = 0;
  let retTaxable = 0;
  let bill = '';
  const returns: string[] = [];
  let crNo = '';

  try {
    await test.step(`Precondition: ${COMPANY}; a NEW registered customer ${party} with a test GSTIN (same state: CGST + SGST)`, async () => {
      await app.useCompany(COMPANY);
      await omore.newParty(app, party);                                  // Create/F2 in Select Party, bill left unsaved
      await td.ensureSupplierGstin(app, party, 'QA_Supplier', pan);      // Ledger Type Registered + test GSTIN (read back)
    });

    await test.step(`1. Log in and open QA GST Pharma Distribution (here: ${COMPANY}, see the data note)`, async () => {
      await app.useCompany(COMPANY);
    });

    let rows: GridRow[] = [];
    await test.step(`2. Open Report > Statutory Report > GST Report: GSTR-1, press Alt+D, set From/To to the current month and click OK (${from} to ${to})`, async () => {
      rows = await gstr1(app, from, to);
    });

    await test.step('3. Write down Vouchers, Taxable Value, Integrated / Central / State Tax of the rows "Credit/Debit Notes(Registered) - 9B", "Credit/Debit Notes(Unregistered) - 9B" and "B2B Invoices" (baseline)', async () => {
      base = {
        reg: sectionFig(rows, REG_9B, 'Credit/Debit Notes(Registered) - 9B'),
        unreg: sectionFig(rows, UNREG_9B, 'Credit/Debit Notes(Unregistered) - 9B'),
        b2b: sectionFig(rows, /B2B Invoices/i, 'B2B Invoices'),
      };
      await app.note(`baseline: ${JSON.stringify(base)}`);
      await app.screenshot('TC_GST_032_baseline');
    });

    await test.step('4. Open Sale > Bill, select the registered customer in Party Name, add QA_Item_GST12 with Qty 2 at the default rate, save with F10 / End and note the bill number and taxable value', async () => {
      await os.newSaleBill(app);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party Name is ${party}` });
      bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
      expect(bill, 'the new bill shows a Bill No.').toBeTruthy();
      rate = await itemLine(app, 0, ITEM, 2);
      expect(rate, `${ITEM} has a default sale rate`).toBeGreaterThan(0);
      billTaxable = r2(2 * rate);
      await taxPanel(app, 'CGST', halfTax(billTaxable));
      await taxPanel(app, 'SGST', halfTax(billTaxable));
      await os.saveBill(app);                                            // credit bill: Mode Of Payment SAVE, 'Sale Bill Saved Successfully'
      await app.note(`Bill ${bill}: taxable ${billTaxable.toFixed(2)} (2 x ${rate}), CGST ${halfTax(billTaxable)} + SGST ${halfTax(billTaxable)}`);
    });

    await test.step('5-7. Open Sale > Return (Sale Return Credit Note), select the same customer; in "Returns of Bills" press Esc (return without a bill); line 1 QA_Item_GST12, Qty 1, same rate; save with F10 / End and note the credit note number, taxable value and tax', async () => {
      retTaxable = r2(rate);
      crNo = await saleReturn(app, party, ITEM, 1, rate, false);
      returns.push(crNo);
      await app.note(`Cr. Note ${crNo}: taxable ${retTaxable.toFixed(2)}, CGST ${halfTax(retTaxable)} + SGST ${halfTax(retTaxable)}`);
    });

    await test.step('8. Go back to GSTR-1 and reopen it (or use the menu icon > "Refresh List") with the same Alt+D period', async () => {
      rows = await gstr1(app, from, to);
      await app.screenshot('TC_GST_032_after');
    });

    await test.step('9. Read the row "Credit/Debit Notes(Registered) - 9B" and compare it with the baseline', async () => {
      after = {
        reg: sectionFig(rows, REG_9B, 'Credit/Debit Notes(Registered) - 9B'),
        unreg: sectionFig(rows, UNREG_9B, 'Credit/Debit Notes(Unregistered) - 9B'),
        b2b: sectionFig(rows, /B2B Invoices/i, 'B2B Invoices'),
      };
      await app.note(`after: ${JSON.stringify(after)}`);
      expect(after.reg.vouchers, '9B Registered: Vouchers = baseline + 1').toBe(base.reg.vouchers + 1);
      expect(after.reg.taxable, `9B Registered: Taxable Value = baseline + ${retTaxable.toFixed(2)}`).toBe(r2(base.reg.taxable + retTaxable));
      expect(after.reg.cgst, `9B Registered: Central Tax = baseline + ${halfTax(retTaxable).toFixed(2)} (6% of the return)`).toBe(r2(base.reg.cgst + halfTax(retTaxable)));
      expect(after.reg.sgst, `9B Registered: State Tax = baseline + ${halfTax(retTaxable).toFixed(2)} (6% of the return)`).toBe(r2(base.reg.sgst + halfTax(retTaxable)));
      expect(after.reg.igst, '9B Registered: Integrated Tax unchanged (same-state party)').toBe(base.reg.igst);
      expect(after.unreg, '9B Unregistered unchanged (the return is to a registered party)').toEqual(base.unreg);
    });

    await test.step('10. Read the B2B Invoices row and the HSN/SAC Summary row', async () => {
      expect(after.b2b.vouchers, 'B2B: Vouchers = baseline + 1 (only the sale bill; the credit note is not counted)').toBe(base.b2b.vouchers + 1);
      expect(after.b2b.taxable, `B2B: Taxable Value = baseline + the bill's ${billTaxable.toFixed(2)} (not reduced by the return)`).toBe(r2(base.b2b.taxable + billTaxable));
      expect(after.b2b.cgst, `B2B: Central Tax = baseline + the bill's ${halfTax(billTaxable).toFixed(2)}`).toBe(r2(base.b2b.cgst + halfTax(billTaxable)));
      expect(after.b2b.sgst, `B2B: State Tax = baseline + the bill's ${halfTax(billTaxable).toFixed(2)}`).toBe(r2(base.b2b.sgst + halfTax(billTaxable)));
      const hsn = fig(rowOf(rows, /HSN\/SAC/i, 'HSN/SAC Summary').cells);
      await app.note(`HSN/SAC Summary row: ${JSON.stringify(hsn)}`);
    });

    await test.step('11. Click the Credit/Debit Notes(Registered) - 9B row to open its detail and find the credit note number', async () => {
      await app.click(`xpath=(//div[@role="row"]//div[@col-id="Particulars"][contains(normalize-space(.),"Credit/Debit Notes") and contains(normalize-space(.),"(Registered)")])[1]`,
        { note: 'Select the 9B Registered row' });
      await app.press('Enter', { note: 'Open its detail' });
      await app.sleep(4);
      const row = page.locator(`xpath=//div[@role="row"][.//div[@col-id][normalize-space()="${crNo}"]]`).first();
      await row.waitFor({ state: 'visible', timeout: 30000 });
      const txt = ((await row.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').replace(/,/g, '');
      await app.note(`9B detail row of ${crNo}: ${txt}`);
      await app.screenshot('TC_GST_032_9B_detail');
      // QUESTION: the 9B detail columns were never seen live; the row is checked by its text
      expect(txt, `the 9B detail lists credit note ${crNo} for ${party}`).toContain(party);
      const [d, m, y] = today.split('-');
      expect(txt, `the credit note date is today (${today})`).toMatch(new RegExp(`${d}[-/.]${m}[-/.]${y}`));
      expect(txt, `the credit note taxable value ${retTaxable.toFixed(2)} is the saved return's`).toContain(retTaxable.toFixed(2));
      expect(txt, `the credit note tax ${halfTax(retTaxable).toFixed(2)} (CGST = SGST) is the saved return's`).toContain(halfTax(retTaxable).toFixed(2));
      await app.press('Escape', { note: 'Back to GSTR-1' });
      await app.sleep(2);
    });

    await test.step('12. Optional: repeat steps 5-9 with an unregistered inter-state customer and read "Credit/Debit Notes(Unregistered) - 9B" (and, for the expected result, with an unregistered same-state customer)', async () => {
      const other = await newPartyOtherState(app, interParty);
      await app.note(`${interParty}: unregistered, State ${other} (inter-state: IGST)`);
      const ret2 = await saleReturn(app, interParty, ITEM, 1, rate, true);
      returns.push(ret2);
      let rows2 = await gstr1(app, from, to);
      const reg2 = sectionFig(rows2, REG_9B, 'Credit/Debit Notes(Registered) - 9B');
      const unreg2 = sectionFig(rows2, UNREG_9B, 'Credit/Debit Notes(Unregistered) - 9B');
      expect(unreg2.vouchers, '9B Unregistered: Vouchers + 1 (inter-state return to an unregistered party)').toBe(after.unreg.vouchers + 1);
      expect(unreg2.taxable, `9B Unregistered: Taxable Value + ${retTaxable.toFixed(2)}`).toBe(r2(after.unreg.taxable + retTaxable));
      expect(unreg2.igst, `9B Unregistered: Integrated Tax + ${fullTax(retTaxable).toFixed(2)} (12% IGST)`).toBe(r2(after.unreg.igst + fullTax(retTaxable)));
      expect(reg2, '9B Registered unchanged by the unregistered return').toEqual(after.reg);
      // an intra-state unregistered return appears in neither 9B row
      await omore.newParty(app, localParty);                             // no GSTIN, the company's own state
      const ret3 = await saleReturn(app, localParty, ITEM, 1, rate, false);
      returns.push(ret3);
      rows2 = await gstr1(app, from, to);
      expect(sectionFig(rows2, REG_9B, 'Credit/Debit Notes(Registered) - 9B'), 'intra-state unregistered return: 9B Registered unchanged').toEqual(reg2);
      expect(sectionFig(rows2, UNREG_9B, 'Credit/Debit Notes(Unregistered) - 9B'), 'intra-state unregistered return: 9B Unregistered unchanged').toEqual(unreg2);
      after = { ...after, reg: reg2, unreg: unreg2 };
    });

    await test.step('Expected: no error message; the Excel export (a[title="Excel"]) shows the same 9B values as the screen', async () => {
      const dlP = page.waitForEvent('download', { timeout: 60000 });
      await app.click('a[title="Excel"]', { note: 'Excel export of GSTR-1' });
      const dl = await dlP;
      const file = app.testInfo.outputPath(`TC_GST_032_${dl.suggestedFilename() || 'gstr1.xls'}`);
      await dl.saveAs(file);
      await app.note(`downloaded ${dl.suggestedFilename()} -> ${file}`);
      const rowsX = fileRows(file);
      for (const [re, what, f] of [[REG_9B, 'Registered', after.reg], [UNREG_9B, 'Unregistered', after.unreg]] as [RegExp, string, Fig][]) {
        const line = rowsX.find((r) => re.test(r.join(' ')));
        expect(line, `the Excel has the Credit/Debit Notes(${what}) - 9B row`).toBeTruthy();
        const nums = line!.map((c) => c.replace(/,/g, '')).filter((c) => /^-?\d+(\.\d+)?$/.test(c)).map(Number).map(r2);
        await app.note(`Excel 9B ${what}: ${JSON.stringify(line)}`);
        for (const [k, v] of Object.entries(f)) expect(nums, `Excel 9B ${what}: ${k} ${v} as on the screen`).toContain(r2(v));
      }
      const said = await toasts();
      expect(said, 'no error message').not.toMatch(/error|exception|failed|went wrong/i);
      expect(refused, 'nothing was filed, uploaded or sent to the GST portal / GSTN / IRP / e-way bill system, no OTP').toEqual([]);
    });
  } finally {
    page.off('download', onDownload);
    await app.cleanup(async () => {
      for (const no of returns.reverse()) {
        const said = await os.deleteReturn(app, no);
        expect(said, `this run's Cr. Note ${no} is deleted`).not.toMatch(/Can't Delete|Adjustment Available/i);
      }
      if (bill) {
        const said = await os.deleteBill(app, bill);
        expect(said, `this run's Bill ${bill} is deleted`).not.toMatch(/Can't Delete|Cancel Bill|Adjustment Available/i);
      }
      await os.home(app);
    });
    await page.unroute('**/*', guard);
  }
});
