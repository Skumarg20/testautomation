// TC_GST_024: GSTR-1 JSON ("GSTR1 Returns") is valid JSON with b2b, hsn sections and totals equal to the screen   (P2)
// Source: test-cases/library/gst.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps below,
// word for word). Screen facts: backend/knowledge/e2e_scenarios/gst-report.md (LIVE: route /report/gst/gstr1, Alt+D
// "Date Filter" #fromDateFilter/#toDateFilter/#btn-Ok, grid col-ids Particulars, Vouchers, TaxableValue, IntegratedTax,
// CentralTax, StateTax; bottom button #btn-GSTR1 Returns). UNVERIFIED (never seen live): the popup after
// "GSTR1 Returns" (Excel, JSON, HSN Summary, Tax Summary), whether JSON downloads at once, and the key names
// txval/iamt/camt/samt (GST portal schema mirrored by SaveGSTR1Request, margbookscoreapi SaveGSTR1Data.cs:243).
// Test data the script makes itself (precondition step): a NEW Sundry Debtors customer per run (QA_Cus_GST_024_<time>),
// made Registered with a format-valid TEST GSTIN of its own state (testData.ensureSupplierGstin, fresh PAN), and ONE
// credit B2B sale bill today: QA_Item_GST12 (12% GST) 2 x 150 = taxable 300.00, CGST 18.00 + SGST 18.00 (same state),
// so the month always has a B2B bill. That bill must be in the JSON b2b section with its number, taxable value and tax.
// The other expected figures are read from the screen at run time (JSON vs screen of the same bills), never from
// existing data. The bill is DELETED at the end (app.cleanup); the new customer stays (masters are not deleted).
// Company: the sheet names QA GST Pharma Distribution; the script uses QA GST Billing General (os.COMPANY), where the
// sale-bill steps are proven (lib/outstandingSteps, FE_OS_*) and QA_Item_GST12 was sold live (TC_COTH_175), and whose
// GSTR-1 has B2B data (TC_GST_007). QUESTION: is the Pharma Distribution company required for this case?
// Company GSTIN: read from the company's row in the Organisation List (/user-company); nothing is edited there.
// GST safety: the JSON is only DOWNLOADED to the test output folder. Nothing is filed, uploaded or sent to the GST
// portal / GSTN / IRP / e-way bill system: every such request (and any OTP request) is ABORTED and must be none.
// Destructive: creates a customer and a sale bill (the bill is deleted at the end), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'fs';
import type { Download, Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as td from '../../lib/testData';

const COMPANY = os.COMPANY;   // QA GST Billing General: see the data note at the top
const ITEM = 'QA_Item_GST12';
const QTY = 2;
const RATE = 150;
const GST = 12;
const GSTIN_RE = /\b[0-3]\d[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/;
/** Filing / upload / OTP to the GST portal, GSTN, e-invoice IRP or e-way bill system: never allowed in this test. */
const GST_FILING = /(gst\.gov\.in|gstsystem|\.nic\.in|gstn|einvoice|e-invoice|ewaybill|eway|[/_.=-](irp|irn|ewb|otp)(?![a-z])|(?:^|[/_.=-])(?:generate|send|request|verify)[_-]?otp|gstr\w{0,10}[/_-]?(upload|submit|filing|fileReturn|send)|(upload|submit|filing|send)\w{0,10}gstr)/i;
/** Paise round-off allowed between JSON and screen (sheet: "no difference other than paise round-off"). */
const ROUND = 1.0;
const JSON_BTN = 'xpath=//ngb-modal-window//*[self::button or self::a][normalize-space()="JSON"]';

const pad = (n: number) => String(n).padStart(2, '0');
const r2 = (n: number) => Math.round(n * 100) / 100;
const n = (v: unknown): number => (typeof v === 'number' ? v : os.num(String(v ?? '')));

/** Line 1 of the open sale bill: `item` (its M.R.P lot when the lot window opens), qty, rate (as TC_COTH_174). */
async function itemLine(app: App, item: string, qty: number, rate: number): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2.5);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'M.R.P lot window: take the lot' });
    await app.sleep(1.5);
  }
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc %: Enter (next line)' });
  await app.sleep(2);
}

interface GridRow { idx: number; cells: Record<string, string> }
interface Fig { vouchers: number; taxable: number; igst: number; cgst: number; sgst: number }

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
  const scroll = (sel: string, top: number | null, left: number | null) => page.evaluate(([s, t, l]) => {
    const el = document.querySelector(s as string) as HTMLElement | null;
    if (!el) return false;
    if (t !== null) el.scrollTop = t === -1 ? el.scrollHeight : (t as number);
    if (l !== null) el.scrollLeft = l === -1 ? el.scrollWidth : (l as number);
    return true;
  }, [sel, top, left] as [string, number | null, number | null]);
  const V = '.ag-root .ag-body-viewport';
  const H = '.ag-root .ag-center-cols-viewport, .ag-root .ag-body-horizontal-scroll-viewport';
  const height = await page.evaluate((s) => (document.querySelector(s) as HTMLElement | null)?.scrollHeight ?? 0, V);
  for (let top = 0; top <= height + 300; top += 300) {
    await scroll(V, top, null);
    for (const left of [0, 600, 1200, -1]) {
      await page.evaluate(([s, l]) => document.querySelectorAll(s as string).forEach((e) => {
        (e as HTMLElement).scrollLeft = l === -1 ? (e as HTMLElement).scrollWidth : (l as number);
      }), [H, left] as [string, number]);
      await page.waitForTimeout(250);
      await grab();
    }
  }
  await scroll(V, 0, null);
  await page.evaluate((s) => document.querySelectorAll(s).forEach((e) => { (e as HTMLElement).scrollLeft = 0; }), H);
  return [...got.entries()].sort((a, b) => a[0] - b[0]).map(([idx, cells]) => ({ idx, cells }));
}

const fig = (c: Record<string, string>): Fig => ({
  vouchers: n(c.Vouchers), taxable: n(c.TaxableValue), igst: n(c.IntegratedTax), cgst: n(c.CentralTax), sgst: n(c.StateTax),
});
const add = (a: Fig, b: Fig): Fig => ({
  vouchers: a.vouchers + b.vouchers, taxable: r2(a.taxable + b.taxable), igst: r2(a.igst + b.igst), cgst: r2(a.cgst + b.cgst), sgst: r2(a.sgst + b.sgst),
});
const ZERO: Fig = { vouchers: 0, taxable: 0, igst: 0, cgst: 0, sgst: 0 };
const SECTION = /B2C\(Large\)|B2C\(Small\)|Credit\s*\/\s*Debit|Exports|Tax Liability|Adjustment of Advances|Nil Rated|^Total\b|HSN\/SAC|Document Summary/i;

/** The row whose Particulars matches `re` (must be there). */
function rowOf(rows: GridRow[], re: RegExp, what: string): GridRow {
  const r = rows.find((x) => re.test(x.cells.Particulars ?? ''));
  expect(r, `the GSTR-1 grid has the ${what} row`).toBeTruthy();
  return r!;
}

/**
 * Figures of "B2B Invoices - 4A,4B,4C,6B,6C". The knowledge file lists it as a heading with the sub-rows Taxable Sales and
 * Reverse charge supplies: when the heading row carries no figures, its sub-rows (up to the next section) are added.
 * QUESTION: which row holds the B2B figures on screen (the heading itself or only its sub-rows) was never seen live.
 */
function b2bFig(rows: GridRow[]): Fig {
  const head = rowOf(rows, /B2B Invoices/i, 'B2B Invoices');
  if ((head.cells.TaxableValue ?? '').trim()) return fig(head.cells);
  let sum = ZERO;
  for (const r of rows.filter((x) => x.idx > head.idx)) {
    if (SECTION.test(r.cells.Particulars ?? '')) break;
    sum = add(sum, fig(r.cells));
  }
  return sum;
}

/** Sum of the numeric leaves of an entry (a dummy entry sums to 0). */
function numericSum(v: unknown): number {
  if (typeof v === 'number') return Math.abs(v);
  if (Array.isArray(v)) return v.reduce((s: number, x) => s + numericSum(x), 0);
  if (v && typeof v === 'object') return Object.entries(v as Record<string, unknown>)
    .filter(([k]) => !/^(num|rt|pos|inum|idt|ntty|nt_num|nt_dt|flag|chksum|sply_ty|typ|uqc|hsn_sc)$/i.test(k))
    .reduce((s, [, x]) => s + numericSum(x), 0);
  return 0;
}

interface Tax { txval: number; iamt: number; camt: number; samt: number }
/** Sum of txval / iamt / camt / samt of a list of JSON rows. */
function sumTax(list: Record<string, unknown>[]): Tax {
  const t: Tax = { txval: 0, iamt: 0, camt: 0, samt: 0 };
  for (const e of list) { t.txval += n(e.txval); t.iamt += n(e.iamt); t.camt += n(e.camt); t.samt += n(e.samt); }
  return t;
}

function within(got: number, want: number, what: string): void {
  expect(Math.abs(r2(got) - r2(want)), `${what}: JSON ${r2(got).toFixed(2)} vs screen ${r2(want).toFixed(2)} (paise round-off only)`).toBeLessThanOrEqual(ROUND);
}

test('GSTR-1 JSON ("GSTR1 Returns") is valid JSON with b2b, hsn sections and totals equal to the screen',
  { tag: ['@TC_GST_024', '@p2', '@gst', '@gstr1'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_024', createsData: true });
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

  const now = new Date();
  const mm = now.getMonth() + 1;
  const yyyy = now.getFullYear();
  const from = `01-${pad(mm)}-${yyyy}`;
  const to = `${pad(new Date(yyyy, mm, 0).getDate())}-${pad(mm)}-${yyyy}`;
  const fp = `${pad(mm)}${yyyy}`;
  let companyGstin = '';
  let b2b: Fig = ZERO;
  let b2cs: Fig = ZERO;
  let hsn: Fig = ZERO;
  let file = '';
  let raw = '';
  let doc: Record<string, unknown> = {};
  const party = os.freshName('QA_Cus_GST_024');
  const pan = `AAACQ${String(Date.now()).slice(-4)}R`;     // fresh PAN: the party's test GSTIN = <state><pan>1Z<check>
  const taxable = QTY * RATE;                              // 300.00
  const half = Math.round(taxable * GST / 2) / 100;        // CGST = SGST = 18.00 (same state)
  const invoice = taxable + 2 * half;                      // 336.00
  let bill = '';

  try {
    await test.step(`Precondition: ${COMPANY}; new registered customer (test GSTIN); one B2B sale bill today: ${ITEM} ${QTY} x ${RATE} = taxable ${taxable.toFixed(2)}, CGST ${half.toFixed(2)} + SGST ${half.toFixed(2)}`, async () => {
      await app.useCompany(COMPANY);
      await omore.newParty(app, party);                                  // Create/F2 in Select Party, bill left unsaved
      await td.ensureSupplierGstin(app, party, 'QA_Supplier', pan);      // Ledger Type Registered + test GSTIN (read back)
      await os.newSaleBill(app);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party Name is ${party}` });
      bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
      expect(bill, 'the new bill shows a Bill No.').toBeTruthy();
      await itemLine(app, ITEM, QTY, RATE);
      await app.assertVisible(`xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][contains(normalize-space(.),"${half.toFixed(2)}")]`, { note: `CGST ${half.toFixed(2)}` });
      await app.assertVisible(`xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][contains(normalize-space(.),"${half.toFixed(2)}")]`, { note: `SGST ${half.toFixed(2)}` });
      await app.assertVisible(`xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"${invoice.toFixed(2)}")]`, { note: `Invoice Value ${invoice.toFixed(2)}` });
      await os.saveBill(app);                                            // credit bill: Mode Of Payment SAVE, 'Sale Bill Saved Successfully'
    });

    await test.step(`1. Log in and open the company QA GST Pharma Distribution (here: ${COMPANY}, see the data note)`, async () => {
      // the company GSTIN (Company details) is read from its row in the Organisation List, for the check of "gstin"
      await app.goto('/user-company');
      await app.waitText('Organisation List');
      const nameCell = page.locator(`[role=row] [col-id="compname"]`).filter({ hasText: new RegExp(`^\\s*${COMPANY}\\s*$`) }).first();
      await nameCell.waitFor({ state: 'visible', timeout: 90000 });
      const idx = await nameCell.evaluate((c) => c.closest('[role=row]')?.getAttribute('row-index') ?? '');
      const rowText = (await page.locator(`[role=row][row-index="${idx}"]`).allInnerTexts()).join(' ');
      companyGstin = (GSTIN_RE.exec(rowText.toUpperCase()) ?? [''])[0];
      await app.note(`Organisation List row of ${COMPANY}: ${rowText.replace(/\s+/g, ' ').slice(0, 200)}`);
      // QUESTION: the Organisation List is assumed to show the GSTIN column (not seen live); else read it from Company details
      expect(companyGstin, `${COMPANY} is GST-registered: a GSTIN in its Organisation List row`).toMatch(GSTIN_RE);
      await app.useCompany(COMPANY);
    });

    await test.step('2. Open Report > Statutory Report tab > GST Report: GSTR-1 (direct route /report/gst/gstr1)', async () => {
      await app.goto('/report/gst/gstr1');
      await app.waitText('B2B Invoices');
    });

    await test.step(`3. Press Alt+D (or click the date strip); in "Date Filter" set From = first day and To = last day of the month that has the bills (dd-mm-yyyy) and click OK (${from} to ${to})`, async () => {
      await app.press('Alt+D');
      await app.waitText('Date Filter');
      await app.fill('input#fromDateFilter', from, { insideModal: true, fixedDate: true, note: `From ${from}` });
      await app.fill('input#toDateFilter', to, { insideModal: true, fixedDate: true, note: `To ${to}` });
      await app.click('#btn-Ok', { insideModal: true });
      await app.sleep(4);
      await app.assertVisible(`xpath=//*[contains(normalize-space(.),"GSTR-1 ${from}")]`, { note: `Heading GSTR-1 ${from} to ${to}` });
      await app.waitText('B2B Invoices');
    });

    await test.step('4. Write down from the GSTR-1 grid: the B2B Invoices row (Vouchers, Taxable Value, Integrated Tax, Central Tax, State Tax), the B2C(Small) row, the HSN/SAC Summary row and the Total row', async () => {
      const rows = await readGrid(page);
      await app.note(`GSTR-1 grid ${from}..${to}: ${JSON.stringify(rows.map((r) => r.cells))}`.slice(0, 4000));
      b2b = b2bFig(rows);
      b2cs = fig(rowOf(rows, /B2C\(Small\)/i, 'B2C(Small)').cells);
      hsn = fig(rowOf(rows, /HSN\/SAC/i, 'HSN/SAC Summary').cells);
      const total = fig(rowOf(rows, /^\s*Total\b/i, 'Total').cells);
      await app.note(`screen: B2B ${JSON.stringify(b2b)} | B2C(Small) ${JSON.stringify(b2cs)} | HSN/SAC ${JSON.stringify(hsn)} | Total ${JSON.stringify(total)}`);
      await app.screenshot('TC_GST_024_screen');
      // precondition of the sheet: the month has at least one saved B2B bill to a registered party
      expect(b2b.vouchers, `the period ${from}..${to} has at least one B2B bill (sheet precondition)`).toBeGreaterThan(0);
    });

    await test.step('5. Click the bottom button "GSTR1 Returns" (#btn-GSTR1 Returns): a popup opens with the buttons Excel, JSON, HSN Summary, Tax Summary', async () => {
      await app.click('xpath=//*[@id="btn-GSTR1 Returns"]', { note: 'GSTR1 Returns' });
      await app.waitText('Tax Summary');
      for (const b of ['Excel', 'JSON', 'HSN Summary', 'Tax Summary']) {
        await app.assertVisible(`xpath=//ngb-modal-window//*[self::button or self::a][normalize-space()="${b}"]`, { note: `popup button ${b}` });
      }
    });

    await test.step('6. In the popup click "JSON" and save the downloaded file', async () => {
      const dlP = page.waitForEvent('download', { timeout: 60000 });
      await app.click(JSON_BTN, { insideModal: true, note: 'JSON (download only: nothing is filed or uploaded)' });
      const dl = await dlP;
      file = app.testInfo.outputPath(`TC_GST_024_${dl.suggestedFilename() || 'gstr1.json'}`);
      await dl.saveAs(file);
      await app.note(`downloaded ${dl.suggestedFilename()} -> ${file}`);
      await page.waitForTimeout(3000);
      expect(downloads.length, 'the download is ONE file').toBe(1);
    });

    await test.step('7. Open the .json file in a text editor or a browser JSON viewer', async () => {
      raw = fs.readFileSync(file, 'utf-8').replace(/^﻿/, '');
      expect(raw.trim(), 'the file is not empty').not.toBe('');
      expect(raw, 'no HTML inside').not.toMatch(/<\s*(html|!doctype|body|head)\b/i);
      expect(raw, 'no error text inside').not.toMatch(/\b(error|exception|stack ?trace|not found|unauthori[sz]ed)\b/i);
      let parsed: unknown;
      expect(() => { parsed = JSON.parse(raw); }, 'the file opens without a parse error as valid JSON').not.toThrow();
      expect(parsed && typeof parsed === 'object' && !Array.isArray(parsed), 'the JSON is one object (the GSTR-1 return)').toBe(true);
      doc = parsed as Record<string, unknown>;
    });

    await test.step('8. Look at the top-level keys: gstin, fp, and the sections b2b, b2cs (if B2C bills exist), hsn (cdnr / nil only if such data exists)', async () => {
      await app.note(`JSON top-level keys: ${Object.keys(doc).join(', ')}`);
      expect(String(doc.gstin ?? '').toUpperCase(), '"gstin" equals the company GSTIN').toBe(companyGstin);
      expect(String(doc.fp ?? ''), `"fp" equals the period as MMYYYY (${fp})`).toBe(fp);
      expect(Array.isArray(doc.b2b), 'the b2b section is there (the month has B2B bills)').toBe(true);
      expect(doc.hsn && typeof doc.hsn === 'object', 'the hsn section is there').toBeTruthy();
      if (b2cs.taxable !== 0) expect(Array.isArray(doc.b2cs) && (doc.b2cs as unknown[]).length > 0, 'b2cs is there (B2C(Small) has bills)').toBe(true);
      // sections with no data are absent or empty, never filled with zero-value dummy invoices
      for (const [key, val] of Object.entries(doc)) {
        const list = Array.isArray(val) ? val
          : val && typeof val === 'object' && Array.isArray((val as Record<string, unknown>).data) ? (val as Record<string, unknown[]>).data : null;
        if (!list) continue;
        list.forEach((e, i) => expect(numericSum(e), `section ${key} entry ${i + 1} is not a zero-value dummy`).toBeGreaterThan(0));
      }
      if (b2cs.taxable === 0) {
        expect(!doc.b2cs || (Array.isArray(doc.b2cs) && doc.b2cs.length === 0), 'no B2C(Small) on screen: b2cs absent or empty').toBe(true);
      }
    });

    await test.step('9. Add up the taxable values (txval) and tax amounts (iamt, camt, samt) of all invoices in the b2b section and compare with the B2B row written down in step 4', async () => {
      type Inv = { itms?: { itm_det?: Record<string, unknown> }[] };
      const parties = doc.b2b as { ctin?: string; inv?: Inv[] }[];
      const ctins = parties.map((p) => String(p.ctin ?? '').toUpperCase());
      ctins.forEach((c) => expect(c, 'ctin is a party GSTIN').toMatch(GSTIN_RE));
      // this run's bill: in b2b under the new customer's test GSTIN, with its number, taxable value and tax
      const mine = parties.find((p) => (p.inv ?? []).some((i) => String((i as Record<string, unknown>).inum ?? '').trim() === bill.trim()));
      expect(mine, `this run's Bill No. ${bill} is an invoice (inum) of the b2b section`).toBeTruthy();
      expect(String(mine!.ctin ?? '').toUpperCase().slice(2, 12), `its ctin is the new customer's test GSTIN (PAN ${pan})`).toBe(pan);
      const myInv = (mine!.inv ?? []).find((i) => String((i as Record<string, unknown>).inum ?? '').trim() === bill.trim())!;
      const det = (myInv.itms ?? []).map((it) => it.itm_det ?? {});
      const t = sumTax(det);
      expect(r2(t.txval), `Bill ${bill} txval = ${QTY} x ${RATE} = ${taxable.toFixed(2)}`).toBe(taxable);
      expect(r2(t.camt), `Bill ${bill} camt = ${taxable.toFixed(2)} x ${GST / 2}% = ${half.toFixed(2)}`).toBe(half);
      expect(r2(t.samt), `Bill ${bill} samt = ${taxable.toFixed(2)} x ${GST / 2}% = ${half.toFixed(2)}`).toBe(half);
      expect(r2(t.iamt), `Bill ${bill} iamt = 0.00 (same state)`).toBe(0);
      det.forEach((d) => expect(n(d.rt), `Bill ${bill} item rate (rt) = ${GST}%`).toBe(GST));
      expect(new Set(ctins).size, 'b2b: one entry per registered party (no ctin twice)').toBe(ctins.length);
      parties.forEach((p) => expect((p.inv ?? []).length, `party ${p.ctin} has its invoices`).toBeGreaterThan(0));
      const invs = parties.flatMap((p) => p.inv ?? []);
      const sum = { txval: 0, iamt: 0, camt: 0, samt: 0 };
      for (const inv of invs) for (const it of inv.itms ?? []) {
        const d = it.itm_det ?? {};
        sum.txval += n(d.txval); sum.iamt += n(d.iamt); sum.camt += n(d.camt); sum.samt += n(d.samt);
      }
      await app.note(`JSON b2b: ${ctins.length} parties, ${invs.length} invoices, ${JSON.stringify(sum)} | screen ${JSON.stringify(b2b)}`);
      expect(invs.length, 'number of b2b invoices = Vouchers of the B2B Invoices row').toBe(b2b.vouchers);
      within(sum.txval, b2b.taxable, 'b2b sum of txval = Taxable Value of the B2B row');
      within(sum.iamt, b2b.igst, 'b2b sum of iamt = Integrated Tax of the B2B row');
      within(sum.camt, b2b.cgst, 'b2b sum of camt = Central Tax of the B2B row');
      within(sum.samt, b2b.sgst, 'b2b sum of samt = State Tax of the B2B row');
      // b2cs totals equal the B2C(Small) row
      const cs = Array.isArray(doc.b2cs) ? (doc.b2cs as Record<string, unknown>[]) : [];
      const s2 = sumTax(cs);
      await app.note(`JSON b2cs: ${JSON.stringify(s2)} | screen B2C(Small) ${JSON.stringify(b2cs)}`);
      within(s2.txval, b2cs.taxable, 'b2cs sum of txval = Taxable Value of the B2C(Small) row');
      within(s2.iamt, b2cs.igst, 'b2cs sum of iamt = Integrated Tax of the B2C(Small) row');
      within(s2.camt, b2cs.cgst, 'b2cs sum of camt = Central Tax of the B2C(Small) row');
      within(s2.samt, b2cs.sgst, 'b2cs sum of samt = State Tax of the B2C(Small) row');
    });

    await test.step('10. Add up the hsn.data rows (txval, iamt, camt, samt) and compare with the HSN/SAC Summary row', async () => {
      const data = ((doc.hsn as Record<string, unknown>).data ?? []) as Record<string, unknown>[];
      expect(Array.isArray(data) && data.length > 0, 'hsn.data has rows').toBe(true);
      data.forEach((d, i) => {
        expect(String(d.hsn_sc ?? '').trim(), `hsn row ${i + 1} has its HSN code`).not.toBe('');
        expect(String(d.desc ?? '').trim(), `hsn row ${i + 1} (${d.hsn_sc}) has its description`).not.toBe('');
      });
      // QUESTION: the sheet says one row per HSN code, but the portal schema (and TC_CACC_063's HSN Summary: HSN 12345678
      // at 12% and at 5%) keeps one row per HSN AND rate. The sheet's expected value is asserted.
      const codes = data.map((d) => String(d.hsn_sc ?? '').trim());
      expect(new Set(codes).size, 'hsn.data: one row per HSN code').toBe(codes.length);
      const s = sumTax(data);
      await app.note(`JSON hsn: ${data.length} rows ${JSON.stringify(s)} | screen HSN/SAC ${JSON.stringify(hsn)}`);
      within(s.txval, hsn.taxable, 'hsn sum of txval = Taxable Value of the HSN/SAC Summary row');
      within(s.iamt, hsn.igst, 'hsn sum of iamt = Integrated Tax of the HSN/SAC Summary row');
      within(s.camt, hsn.cgst, 'hsn sum of camt = Central Tax of the HSN/SAC Summary row');
      within(s.samt, hsn.sgst, 'hsn sum of samt = State Tax of the HSN/SAC Summary row');
    });

    await test.step('11. Close the popup with Esc', async () => {
      await app.press('Escape');
      await app.sleep(1.5);
      await app.assertNotVisible(JSON_BTN, { note: 'the GSTR1 Returns popup is closed' });
      await app.assertText('B2B Invoices');
      expect(refused, 'nothing was filed, uploaded or sent to the GST portal / GSTN / IRP / e-way bill system, no OTP').toEqual([]);
    });
  } finally {
    page.off('download', onDownload);
    await app.cleanup(async () => {
      if (bill) {
        await os.home(app);
        const said = await os.deleteBill(app, bill);
        expect(said, `this run's Bill ${bill} is deleted`).not.toMatch(/Can't Delete|Cancel Bill|Adjustment Available/i);
        await os.saleBillList(app);
        expect(await os.inList(app, bill), `Bill ${bill} is gone from the Sale > Bill list`).toBe(false);
      }
      await os.home(app);
    });
    await page.unroute('**/*', guard);
  }
});
