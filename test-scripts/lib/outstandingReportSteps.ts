/**
 * Report-side steps for the Outstanding specs FE_OS_044-084 (Downloads/TestCases (3).xlsx, sheet "Outstanding",
 * written 14-Dec-2026 WITHOUT the live app: the login was in use). The transaction steps (sale bill, receipt, sale
 * return, Bill Adjustment window, the bill-wise view) come from lib/outstandingSteps.ts, which was seen live on
 * 11-Dec-2026 and is only imported here, never changed.
 *
 * What is NOT seen live yet (every place says `TODO live:`):
 *  - the Ageing popup (F4 in the bill-wise view): AgeingSelection, ageing.modal.ts - an ag-grid with the columns
 *    FromValue / ToValue (defaults 1-30, 31-60, 61-90, 91-120, 121-365), radios 'Bill Date' (default) / 'Due Date',
 *    OK appends an open last bucket (last To + 1, no To). Its validation uses the BROWSER alert():
 *    'Row n: To Day must be greater than From Day', 'Row n: From Day must be greater than previous To Day (x)'.
 *    The headers of the bucket columns in the report after OK are not known: buckets are found by the two numbers
 *    in a header (e.g. '31-60', '31 To 60', '31 - 60 Days').
 *  - Alt+D (date range popup), F7 party wise / F9 summary / F8 detail, 'C' (Control Room of the report),
 *    the report's Excel / PDF / Print / Share icons (margheadermenu: exportexcel, exportpdf, printPdf, share).
 *  - Edit Outstanding (/transaction/editoutstanding), the Trial Balance and ledger list reads (copied from the
 *    hand-written, not-yet-run specs reports/TC_CACC_050 and TC_CACC_201), the bill-wise Opening Balance window.
 * Routes (code KB, report.module.ts): /report/outstanding/receivable|payable, /report/patientOutstandingReport/<type>.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { App } from './app';
import * as os from './outstandingSteps';
import * as ps from './purchaseSteps';
import { dmy, today } from './render';

export const COMPANY = os.COMPANY;
export const CHEMIST = 'QA GST Chemist';
const MODAL = 'ngb-modal-window';
const wait = (app: App, ms: number) => app.page.waitForTimeout(ms);

/** dd-mm-yyyy of today - n days (the app's date format). */
export const daysAgo = (n: number): string => dmy(today(-n));

/** Text of the last open window. */
export async function modalText(app: App): Promise<string> {
  return ((await app.page.locator(`${MODAL}:visible`).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
}

/** Browser alert() / confirm() texts from now on (the app's auth handler still accepts them). */
export function watchDialogs(app: App): () => string[] {
  const seen: string[] = [];
  app.page.on('dialog', (d) => { seen.push(d.message()); });
  return () => [...seen];
}

// ------------------------------------------------------------------------------------------------ parties

export interface PartyOpts {
  creditDays?: number;
  /** Balancing Method 'On Account' (default Bill By Bill) */
  onAccount?: boolean;
  /** Sundry Creditors (a supplier) instead of the default Sundry Debtors */
  creditor?: boolean;
  /** opening balance Dr with its bill-wise rows (Opening Balance window) */
  opening?: { amount: number; bills: { no: string; amount: number; daysAgo?: number }[] };
}

/**
 * In the open 'Select Party' window: Create/F2 a new ledger with the options, save it and pick it. Same steps as
 * os.createParty (seen live), plus Credit Days, Balancing Method, group and the bill-wise opening.
 */
export async function createPartyEx(app: App, party: string, o: PartyOpts = {}): Promise<void> {
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  if (o.creditor) {
    // TODO live: Account Group is an autocomplete (#drpAccountGroup); the pick of 'Sundry Creditors' is not recorded
    await app.press('Control+a', { target: '#drpAccountGroup' });
    await app.fill('#drpAccountGroup', 'Sundry Cred', { insideModal: true, note: 'Account Group Sundry Creditors' });
    await app.sleep(2);
    await app.click('xpath=//*[self::li or self::button or self::a or self::span][normalize-space()="Sundry Creditors"]', { insideModal: true });
    await app.assertValue('#drpAccountGroup', 'Sundry Creditors');
  } else {
    await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  }
  if (o.onAccount) {
    // TODO live: option text of select#ddlBalancingMethod ('On Account' per backend/knowledge/accounts.yaml, value 3)
    await app.select('#ddlBalancingMethod', 'On Account', { insideModal: true, note: 'Balancing Method On Account' });
  }
  if (o.creditDays !== undefined) {
    await app.press('Control+a', { target: '#txtCreditDays' });
    await app.fill('#txtCreditDays', o.creditDays, { insideModal: true, note: `Credit Days ${o.creditDays}` });
  } else {
    await app.assertValue('#txtCreditDays', '0', { note: 'Credit Days 0' });
  }
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, note: 'Mobile No. 1 (mandatory)' });
  if (o.opening) await openingBalance(app, o.opening);
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.pickParty(app, party);
}

/**
 * Opening Balance (Dr) of a Bill By Bill ledger and its bill-wise rows (AddOpeningBalanceLedger, title 'Opening
 * Balance': grid Date / Bill No / Days / Amount, F10 save; the rows must add up to the opening).
 * TODO live: how the window opens (Enter on #txtOpeningBalance is assumed) and the column ids of its grid.
 */
export async function openingBalance(app: App, o: NonNullable<PartyOpts['opening']>): Promise<void> {
  await app.press('Control+a', { target: '#txtOpeningBalance' });
  await app.fill('#txtOpeningBalance', o.amount, { insideModal: true, note: `Opening Balance ${o.amount} Dr` });
  await app.press('Enter', { target: '#txtOpeningBalance' });
  await app.waitText('Opening Balance');
  await app.sleep(2);
  for (let i = 0; i < o.bills.length; i++) {
    const b = o.bills[i];
    if (b.daysAgo) await gridCell(app, 'Opening Balance', i, /^date$/i, daysAgo(b.daysAgo));
    await gridCell(app, 'Opening Balance', i, /^bill\s*no/i, b.no);
    await gridCell(app, 'Opening Balance', i, /^amount/i, b.amount);
  }
  await app.press('F10', { note: 'Opening Balance: F10 Save' });
  await app.sleep(2);
}

/** Type a value into a cell of the grid of the open window `title`; the column is found by its header text. */
export async function gridCell(app: App, title: string, row: number, header: RegExp, value: string | number): Promise<void> {
  const colId = await app.page.evaluate(({ title, src, flags }) => {
    const re = new RegExp(src, flags);
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length
      && ((e as HTMLElement).innerText || '').includes(title)).pop();
    const h = m && [...m.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    return h ? h.getAttribute('col-id') : null;
  }, { title, src: header.source, flags: header.flags });
  if (!colId) throw new Error(`The '${title}' window has no column ${header}`);
  const cell = `xpath=(//ngb-modal-window[contains(.,"${title}")]//div[@row-index="${row}"]//div[@col-id="${colId}"])[1]`;
  await app.dblclick(cell, { insideModal: true, note: `${title}: row ${row + 1} ${colId}` });
  await app.sleep(0.8);
  const input = `${cell}//input`;
  await app.press('Control+a', { target: input });
  await app.fill(input, value, { insideModal: true, note: `${colId} = ${value}` });
  await app.press('Enter', { target: input });
  await app.sleep(1);
}

/** A new ledger with the options, made from the Select Party window of a new sale bill; ends on the dashboard. */
export async function newLedger(app: App, party: string, o: PartyOpts = {}): Promise<void> {
  await os.newSaleBill(app);
  await createPartyEx(app, party, o);
  await os.home(app);
}

// ------------------------------------------------------------------------------------------------ sale bill (dated)

/** Bill date of the open (new) bill. Sale BackDate Billing must be Yes for an earlier date. */
export async function setBillDate(app: App, date: string): Promise<void> {
  // TODO live: Enter on the date may move into the party field; a 'Date is not matching with your Computer Date'
  // toast is expected for a date other than today (backend/knowledge/sale.yaml)
  await app.click('input[id^="txtbillDate"]', { note: 'Bill Date' });
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  await app.fill('input[id^="txtbillDate"]', date, { fixedDate: true, note: `Bill Date ${date}` });
  await app.press('Tab', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(1.5);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Party is already chosen: close the party list' });
  await app.assertValue('input[id^="txtbillDate"]', date, { note: `Bill Date is ${date}` });
}

/**
 * One credit sale bill of `amount` (QA_Item_Exempt x amount/50, as os.saleBill) dated `back` days ago.
 * `create`: the party is made first (true = Bill By Bill debtor, Credit Days 0; or the options).
 */
export async function saleBillOn(app: App, party: string, amount: number, back: number,
  opts: { create?: boolean | PartyOpts; cash?: number } = {}): Promise<string> {
  await os.newSaleBill(app);
  if (opts.create) await createPartyEx(app, party, opts.create === true ? {} : opts.create);
  else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  if (back) await setBillDate(app, daysAgo(back));
  await os.itemLine(app, amount);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app, { cash: opts.cash });
  return no;
}

/** Sale > Bill list -> three dots of the bill -> Cancel -> reason -> Yes. Returns the toasts. */
export async function cancelBill(app: App, no: string, reason: string): Promise<string> {
  await os.saleBillList(app);
  const row = `//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]]`;
  await app.click(`xpath=${row}//div[@col-id="entryNo"]`, { note: `Focus row ${no}` });
  await app.click(`xpath=${row}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
  await app.sleep(1.5);
  // TODO live: menu entry text 'Cancel' and the reason box of the cancel window
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Cancel"]', { note: 'Cancel' });
  await app.sleep(1.5);
  const toasts = os.watchToasts(app);
  await app.fill(`xpath=(//ngb-modal-window//textarea | //ngb-modal-window//input[@type="text"])[last()]`, reason, { insideModal: true, note: `Reason: ${reason}` });
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Save"])[last()]', { insideModal: true, note: 'Confirm cancel' });
  await app.sleep(3);
  return toasts();
}

/** Status-like text of the bill's row in the open Sale Bill list (whole row text). */
export async function listRowText(app: App, no: string): Promise<string> {
  return (await app.page.locator(`xpath=(//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]])[1]`).innerText().catch(() => '')).replace(/\s+/g, ' ');
}

// ------------------------------------------------------------------------------------------------ purchase

/** Purchase bill of `amount` (QA_Item_Exempt x amount/50 at rate 50) to `supplier`; returns the Invoice No. typed. */
export async function purchaseBill(app: App, supplier: string, amount: number, opts: { create?: boolean } = {}): Promise<string> {
  const inv = os.freshName('QAINV').replace(/^QAINV_/, 'QA');
  await ps.newPurchaseBill(app);
  if (opts.create) await createPartyEx(app, supplier, { creditor: true });
  else await ps.pickParty(app, supplier);
  await ps.billHeader(app, inv);
  await ps.pickItem(app, os.ITEM);
  // TODO live: QA GST Billing General may ask Batch / Expiry for this item; not recorded for purchase here
  await ps.cell(app, 'quantity', amount / os.RATE);
  await ps.cell(app, 'salePurchaseRate', os.RATE);
  await ps.savePurchaseBill(app);
  await os.home(app);
  return inv;
}

// ------------------------------------------------------------------------------------------------ the report

/** Outstanding Receivable (Alt+O) or Payable (route) party list. */
export async function openReport(app: App, kind: 'receivable' | 'payable' = 'receivable'): Promise<void> {
  await os.home(app);
  if (kind === 'receivable') {
    await app.press('Alt+o', { note: 'Outstanding Receivable Ledger Wise (Alt+O)' });
    await app.waitText('Outstanding Receivable Report');
  } else {
    // TODO live: the payable list's title; route from the code KB (report.module.ts:184 /outstanding/:type)
    await app.goto('/report/outstanding/payable');
    await app.waitText('Outstanding Payable');
  }
  await app.sleep(4);
}

const partyCell = (party: string) => `xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="${party}"]`;

/** Search the party in the open list; true when it is listed. */
export async function findParty(app: App, party: string): Promise<boolean> {
  for (let t = 0; t < 3 && !(await app.page.locator(partyCell(party)).count()); t++) {
    await app.fill('input#SearchBox >> visible=true', party, { optional: true, note: `Search ${party}` });
    await app.sleep(2.5);
  }
  return (await app.page.locator(partyCell(party)).count()) > 0;
}

/** The party's '₹ Balance' in the open list (col-id "0", e.g. '1,000.00 Dr'). */
export async function listBalance(app: App, party: string): Promise<string> {
  return (await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="${party}"]]//div[@col-id="0"]`).first().innerText().catch(() => '')).trim();
}

/** Open list -> the party -> Enter: the bill-wise view (waits for 'Due Date'). */
export async function billWise(app: App, party: string, kind: 'receivable' | 'payable' = 'receivable'): Promise<void> {
  await openReport(app, kind);
  if (!(await findParty(app, party))) throw new Error(`${party} is not in the Outstanding ${kind} list`);
  await app.click(partyCell(party), { note: `Party ${party}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Bill-wise view' });
  await app.waitText('Due Date');
  await app.sleep(3);
}

export type GridRow = Record<string, string>;
export interface Grid { heads: string[]; rows: GridRow[] }

/**
 * Every row of the main report grid (not a window), scrolled to the right so every column is drawn. Each row is
 * keyed by its header text (as shown) AND by 'col:<col-id>'. Footer rows (Grand Total) are included.
 */
export async function readGrid(app: App, where: 'page' | 'modal' = 'page'): Promise<Grid> {
  const out = await app.page.evaluate(async (inModal) => {
    const root: ParentNode = inModal
      ? ([...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop() || document)
      : document;
    const inWin = (e: Element) => !!e.closest('ngb-modal-window');
    const heads: Record<string, string> = {};
    const rows: Record<string, Record<string, string>> = {};
    const grab = () => {
      // Live 14-Dec-2026 (FE_OS_044, probed): after Ageing Analysis the slab names ('1 To 30' ... '>= 366') are GROUP
      // headers (col-id '<n-1>_0') over columns 'PendingAmount<n>', all titled 'Pending Amt.': such a column is named by
      // its slab.
      const groupName: Record<string, string> = {};
      root.querySelectorAll('.ag-header-group-cell[col-id]').forEach((g) => {
        if (!inModal && inWin(g)) return;
        const t = ((g as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t) groupName[g.getAttribute('col-id')!] = t;
      });
      root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        if (!inModal && inWin(h)) return;
        let t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        const id = h.getAttribute('col-id')!;
        const m = id.match(/^PendingAmount(\d+)$/);
        if (m && groupName[`${Number(m[1]) - 1}_0`]) t = groupName[`${Number(m[1]) - 1}_0`];
        if (t) heads[id] = t;
      });
      root.querySelectorAll('[role=row]').forEach((r) => {
        if ((!inModal && inWin(r)) || r.closest('.ag-header') || !((r as HTMLElement).innerText || '').trim()) return;
        const k = String(Math.round(r.getBoundingClientRect().top));
        rows[k] = rows[k] || {};
        r.querySelectorAll('[col-id]').forEach((c) => { rows[k][c.getAttribute('col-id')!] = ((c as HTMLElement).innerText || '').trim(); });
      });
    };
    grab();
    const vs = [...root.querySelectorAll('.ag-body-viewport, .ag-center-cols-viewport')].filter((v) => inModal || !inWin(v)) as HTMLElement[];
    for (const v of vs.slice(0, 2)) {
      const hv = [...root.querySelectorAll('.ag-header-viewport')].filter((e) => inModal || !inWin(e)) as HTMLElement[];
      for (let x = 0; x <= v.scrollWidth + 600; x += 500) {
        v.scrollLeft = x; hv.forEach((h) => { h.scrollLeft = x; });   // the header scrolls with the body (group names)
        await new Promise((r) => setTimeout(r, 250)); grab();
      }
      v.scrollLeft = 0;
    }
    return { heads, rows: Object.keys(rows).sort((a, b) => Number(a) - Number(b)).map((k) => rows[k]) };
  }, where === 'modal');
  const heads = Object.values(out.heads);
  const rows = out.rows.map((r) => {
    const o: GridRow = {};
    for (const [id, v] of Object.entries(r)) { o[`col:${id}`] = v; if (out.heads[id]) o[out.heads[id]] = v; }
    return o;
  });
  return { heads, rows };
}

/** The bill rows (no Grand Total) of the bill-wise view, with BillNo cut to its first word. */
export function billRows(g: Grid): GridRow[] {
  return g.rows.filter((r) => !/grand\s*total|^total$/i.test(Object.values(r).join(' ').slice(0, 60)) && (r['col:BillNo'] || '').trim())
    .map((r) => ({ ...r, BillNo: (r['col:BillNo'] || '').trim().split(/\s+/)[0] }));
}

/** The Grand Total row of a grid (undefined when none). */
export function totalRow(g: Grid): GridRow | undefined {
  return g.rows.find((r) => /grand\s*total/i.test(Object.values(r).join(' ')));
}

/** Footer (trialBalFoot) value of a column of the open report (as TC_CACC_201; TODO live: footer id). */
export async function footer(app: App, colId = 'Outstanding'): Promise<string> {
  return (await app.page.locator(`xpath=(//*[@id="trialBalFoot"]//div[contains(@class,"ag-cell")][@col-id="${colId}"])[1]`).innerText().catch(() => '')).trim();
}

/** The header of the ageing bucket from..to (to = null: the open last bucket), or undefined. */
export function bucketHead(heads: string[], from: number, to: number | null): string | undefined {
  return heads.find((h) => {
    const n = (h.match(/\d+/g) || []).map(Number);
    if (to === null) return n.length >= 1 && n[0] === from && (n.length === 1 || /above|\+|more|>/i.test(h));
    return n.length >= 2 && n[0] === from && n[1] === to;
  });
}

/** Ageing bucket headers present in a grid ('1-30', ...). */
export function bucketHeads(heads: string[]): string[] {
  return heads.filter((h) => /^\D{0,12}\d+\s*(-|to)\s*\d+\D{0,12}$|^\D{0,12}\d+\s*(\+|and above|above)/i.test(h));
}

/** The bucket headers in which the row has a non-zero amount. */
export function bucketsWithAmount(row: GridRow, heads: string[]): string[] {
  return bucketHeads(heads).filter((h) => os.num(row[h]) !== 0);
}

// ------------------------------------------------------------------------------------------------ ageing popup (F4)

export type Slab = { from: string; to: string };

/** F4 in the bill-wise view: the Ageing popup; returns its slabs. */
export async function openAgeing(app: App): Promise<Slab[]> {
  await app.press('F4', { note: 'F4 Ageing Analysis' });
  await app.waitText('Bill Date');
  await app.sleep(2);
  return ageingSlabs(app);
}

/** Rows of the Ageing popup grid (FromValue / ToValue). */
export async function ageingSlabs(app: App): Promise<Slab[]> {
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [];
    const by: Record<string, { from: string; to: string }> = {};
    m.querySelectorAll('[role=row][row-index]').forEach((r) => {
      const k = r.getAttribute('row-index')!;
      by[k] = by[k] || { from: '', to: '' };
      const f = r.querySelector('[col-id="FromValue"]') as HTMLElement | null;
      const t = r.querySelector('[col-id="ToValue"]') as HTMLElement | null;
      const val = (e: HTMLElement) => ((e.querySelector('input') as HTMLInputElement | null)?.value ?? e.innerText ?? '').trim();
      if (f) by[k].from = val(f);
      if (t) by[k].to = val(t);
    });
    return Object.keys(by).sort((a, b) => Number(a) - Number(b)).map((k) => by[k]);
  });
}

/** Which radio of the Ageing popup is on ('Bill Date' / 'Due Date'). TODO live: radio markup. */
export async function ageingBasisShown(app: App): Promise<string> {
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    const r = m && ([...m.querySelectorAll('input[type=radio]')] as HTMLInputElement[]).find((x) => x.checked);
    if (!r) return '';
    const lab = (r.id && m!.querySelector(`label[for="${r.id}"]`)) || r.closest('label') || r.parentElement;
    return ((lab as HTMLElement)?.innerText || r.value || '').trim();
  });
}

/** Choose 'Bill Date' or 'Due Date' in the Ageing popup. */
export async function ageingBasis(app: App, basis: 'Bill Date' | 'Due Date'): Promise<void> {
  await app.click(`xpath=(//ngb-modal-window)[last()]//label[normalize-space()="${basis}"] | (//ngb-modal-window)[last()]//*[normalize-space(text())="${basis}"]/preceding-sibling::input[@type="radio"]`, { insideModal: true, note: `Ageing on ${basis}` });
  await app.sleep(1);
}

/** Type a value into one slab cell (row 0-based; FromValue / ToValue). */
export async function ageingCell(app: App, row: number, col: 'FromValue' | 'ToValue', value: number): Promise<void> {
  const cell = `xpath=(//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${col}"]`;
  await app.dblclick(cell, { insideModal: true, note: `Slab row ${row + 1} ${col}` });
  await app.sleep(0.8);
  await app.press('Control+a', { target: `${cell}//input` });
  await app.fill(`${cell}//input`, value, { insideModal: true, note: `${col} = ${value}` });
  await app.press('Tab', { target: `${cell}//input` });
  await app.sleep(0.8);
}

/** Set every slab of the popup (extra rows are not added: TODO live, how a row is added / removed). */
export async function ageingSet(app: App, slabs: [number, number][]): Promise<void> {
  for (let i = 0; i < slabs.length; i++) {
    await ageingCell(app, i, 'FromValue', slabs[i][0]);
    await ageingCell(app, i, 'ToValue', slabs[i][1]);
  }
}

/** OK of the Ageing popup. Returns the browser alerts raised by it and whether the popup is still open. */
export async function ageingOk(app: App): Promise<{ alerts: string[]; stillOpen: boolean }> {
  const dialogs = watchDialogs(app);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"OK")]', { insideModal: true, note: 'Ageing: OK' });
  await app.sleep(3);
  const stillOpen = (await app.page.locator(`${MODAL}:visible`).count()) > 0 && /From Day|To Day|Bill Date/i.test(await modalText(app));
  return { alerts: dialogs(), stillOpen };
}

// ------------------------------------------------------------------------------------------------ report keys

/** A report key (F7 / F8 / F9 / Alt+D / C) and a short wait. */
export async function reportKey(app: App, key: string, note: string): Promise<void> {
  await app.press(key, { note });
  await app.sleep(4);
}

/**
 * Alt+D: the date range popup (ReportDateRange). TODO live: its two date boxes (first = From, second = To are
 * assumed) and its OK button.
 */
export async function reportDates(app: App, from: string | null, to: string): Promise<void> {
  await app.press('Alt+d', { note: 'Alt+D Date' });
  await app.sleep(2);
  const box = (n: number) => `xpath=((//ngb-modal-window)[last()]//input[contains(@class,"mydate") or contains(@id,"Date") or contains(@id,"date")])[${n}]`;
  if (from) {
    await app.press('Control+a', { target: box(1) });
    await app.fill(box(1), from, { insideModal: true, fixedDate: true, note: `From ${from}` });
  }
  await app.press('Control+a', { target: box(2) });
  await app.fill(box(2), to, { insideModal: true, fixedDate: true, note: `To ${to}` });
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Show")]', { insideModal: true, note: 'Date range: OK' });
  await app.sleep(4);
}

/** First day of the current financial year (1-Apr), dd-mm-yyyy. */
export function fyStart(): string {
  const d = new Date();
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `01-04-${y}`;
}

/** Export icon of the open report ('Excel' / 'PDF'): the file is saved; returns its path. TODO live: icon titles. */
export async function exportReport(app: App, kind: 'Excel' | 'PDF'): Promise<string> {
  const sel = kind === 'Excel'
    ? 'xpath=(//*[(@title="Excel" or @title="Export Excel" or @title="Export To Excel" or @ngbtooltip="Excel") and not(ancestor::ngb-modal-window)])[1]'
    : 'xpath=(//*[(@title="PDF" or @title="Pdf" or @title="Export PDF" or @ngbtooltip="PDF") and not(ancestor::ngb-modal-window)])[1]';
  await app.download(sel, { note: `${kind} export`, timeoutMs: 90000 });
  return String(app.vars.download ?? '');
}

/** Text of a downloaded Excel (every cell, rows as lines, cells joined by ' | ') or PDF, read with Python. */
export function fileText(file: string): string {
  if (!file || !fs.existsSync(file)) return '';
  const py = fs.existsSync(path.resolve('..', '.venv', 'Scripts', 'python.exe')) ? path.resolve('..', '.venv', 'Scripts', 'python.exe') : 'python';
  const code = file.toLowerCase().endsWith('.pdf')
    ? 'import sys,pypdf\nr=pypdf.PdfReader(sys.argv[1])\nprint("\\n".join((p.extract_text() or "") for p in r.pages))'
    : 'import sys,openpyxl\nwb=openpyxl.load_workbook(sys.argv[1],data_only=True)\nfor ws in wb.worksheets:\n  for r in ws.iter_rows(values_only=True):\n    v=[str(c) for c in r if c is not None]\n    print(" | ".join(v)) if v else None';
  try {
    return execFileSync(py, ['-I', '-c', code, file], { encoding: 'utf-8' });
  } catch (e) {
    return `(could not read ${file}: ${String(e).slice(0, 160)})`;
  }
}

// ------------------------------------------------------------------------------------------------ ledger / trial balance

/** Ledger list (Alt+L): the party's closing balance (col-id "0", '600.20 Dr'), as TC_CACC_050 (TODO live). */
export async function ledgerBalance(app: App, party: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', party, { note: `Search ${party}` });
  await app.sleep(3);
  return app.readValue(`xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="${party}"]]//div[@col-id="0"]`, 'ledgerBal', { note: `${party} closing balance` });
}

/** Trial Balance (group wise, Expand All): Debit / Credit of a group row, as TC_CACC_201 (TODO live). */
export async function trialBalanceGroup(app: App, group: string): Promise<{ debit: string; credit: string }> {
  await os.home(app);
  await app.goto('/report/trialbalance/tb-group');
  await app.waitText('Trial Balance');
  await app.sleep(4);
  await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { optional: true });
  await app.sleep(3);
  const row = `xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${group}"]])[1]`;
  const debit = (await app.page.locator(`${row}//div[@col-id="Debit"]`).first().innerText().catch(() => '')).trim();
  const credit = (await app.page.locator(`${row}//div[@col-id="Credit"]`).first().innerText().catch(() => '')).trim();
  await app.note(`Trial Balance ${group}: Debit ${debit || '-'} Credit ${credit || '-'}`);
  return { debit, credit };
}

// ------------------------------------------------------------------------------------------------ Edit Outstanding

/**
 * Data Management > Edit Outstanding (/transaction/editoutstanding) -> Ledger List -> the party.
 * TODO live: the screen's title, its Ledger List window and the grid's Balance column.
 */
export async function openEditOutstanding(app: App, party: string): Promise<void> {
  await os.home(app);
  await app.goto('/transaction/editoutstanding');
  await app.waitText('Edit Outstanding');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window//input[@id="SearchBox"] | //input[@id="SearchBox"])[last()]', party, { note: `Ledger List: ${party}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//div[@col-id][normalize-space()="${party}"])[1]`, { note: `Party ${party}` });
  await app.press('Enter');
  await app.sleep(3);
}

/** Type a new Balance for the bill in Edit Outstanding; returns the toasts / alerts seen. */
export async function editBalance(app: App, billNo: string, value: number): Promise<string> {
  const toasts = os.watchToasts(app);
  const colId = await app.page.evaluate(() => {
    const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => /^balance/i.test(((x as HTMLElement).innerText || '').trim()));
    return h ? h.getAttribute('col-id') : null;
  });
  if (!colId) throw new Error('Edit Outstanding: no Balance column');
  const cell = `xpath=(//div[@role="row"][.//div[contains(normalize-space(.),"${billNo}")]]//div[@col-id="${colId}"])[1]`;
  await app.dblclick(cell, { note: `Balance of ${billNo}` });
  await app.sleep(0.8);
  await app.press('Control+a', { target: `${cell}//input` });
  await app.fill(`${cell}//input`, value, { note: `Balance ${value}` });
  await app.press('Enter', { target: `${cell}//input` });
  await app.sleep(2);
  return `${await toasts()} ${await modalText(app)}`.trim();
}

/** The Balance cell of the bill in Edit Outstanding, as shown now. */
export async function editBalanceShown(app: App, billNo: string): Promise<number> {
  const g = await readGrid(app);
  const r = g.rows.find((x) => Object.values(x).some((v) => v.split(/\s+/)[0] === billNo));
  const k = r && Object.keys(r).find((h) => /^balance/i.test(h));
  return k ? os.num(r![k]) : NaN;
}

/** F10 / Save of Edit Outstanding; returns the toasts. */
export async function saveEditOutstanding(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[contains(normalize-space(),"Save") and not(ancestor::ngb-modal-window)]', { optional: true, note: 'Save' });
  await app.press('F10', { optional: true, unlessText: 'Successfully', note: 'F10 Save' });
  await app.sleep(3);
  return toasts();
}

// ------------------------------------------------------------------------------------------------ menus

/** Utilities & Tools page (/mb/utillity-menu): is an entry with this text shown? */
export async function utilityEntryShown(app: App, label: string): Promise<boolean> {
  await os.home(app);
  await app.goto('/mb/utillity-menu');
  await app.sleep(4);
  return os.seen(app, label);
}

/** Leave any report / screen for the dashboard. */
export async function home(app: App): Promise<void> {
  await os.home(app);
}

// ------------------------------------------------------------------------------------------------ vouchers

/** Ledger Master window of a voucher line: search and take the ledger. */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Type an amount digit by digit (the voucher grid keeps only typed keys: os.typeDigits is not exported). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await wait(app, 250); }
}

/**
 * Receipt (Alt+R) for an On Account party: Cr party, amount, Enter. Returns true when a Bill Adjustment window
 * opened (it must not for On Account, backend/knowledge/accounts.yaml); then Dr Cash is kept and F10 saves.
 */
export async function receiptNoAdjust(app: App, party: string, amount: number): Promise<boolean> {
  await os.home(app);
  await app.press('Alt+r', { note: 'New Receipt (Alt+R)' });
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  await app.press('Enter', { note: 'Receipt Mode: Cash Account' });
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await pickLedger(app, party);
  await digits(app, '#txt-drAmount-0', amount);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${amount}` });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
  await app.sleep(4);
  const adj = await os.seen(app, 'Bill Adjustment');
  await app.screenshot('receipt_on_account');
  if (adj) {
    await app.note('A Bill Adjustment window opened for the On Account party');
    await os.adjSave(app);
  }
  // TODO live: for an On Account party the cursor may go to the narration; F10 saves
  await app.press('F10', { note: 'Save the receipt (F10)' });
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
  await os.home(app);
  return adj;
}

/** Receipt list -> the party's receipt -> Del -> Yes. Returns the app's answer (toasts + window text); no wait for success. */
export async function tryDeleteReceipt(app: App, party: string): Promise<string> {
  await os.openReceipt(app, party);
  const toasts = os.watchToasts(app);
  await app.press('Delete', { note: 'Del Delete' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, optional: true, note: 'Confirmation: Yes' });
  await app.sleep(4);
  const said = `${await toasts()} ${await modalText(app)}`.trim();
  await app.note(`Delete of the receipt of ${party}: ${said || '(no message)'}`);
  await os.home(app);
  return said;
}

/** Is a receipt of the party in the Receipt list? */
export async function receiptListed(app: App, party: string): Promise<boolean> {
  await os.home(app);
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  const n = await app.page.locator(`xpath=//div[@role="row"]//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]`).count();
  await os.home(app);
  return n > 0;
}

/**
 * Journal (Accounting Trans. > Journal > Create): line 1 Cr the party, amount, Enter -> the Bill Adjustment window
 * is open (steps of the hand-written accounting/TC_CACC_147; TODO live).
 */
export async function journalCrTo(app: App, party: string, amount: number): Promise<void> {
  await os.home(app);
  await app.openScreen('journal');
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list to set Cr' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="creditOrDebit"])[1]', { note: 'Cr/Dr of line 1' });
  await app.press('C', { note: 'Cr' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, party);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]', { note: 'Credit of line 1' });
  await app.sleep(1);
  await digits(app, '#txt-crAmount-0', amount);
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
}

/**
 * Credit Note (Accounting Trans. > Credit Note > Create): Cr the party `amount` -> Bill Adjustment 'Agst Ref' ->
 * the bill -> F10; Dr `drLedger` -> Save (steps of the hand-written accounting/TC_CACC_150; TODO live).
 */
export async function creditNoteAgst(app: App, party: string, amount: number, bill: string, drLedger: string): Promise<void> {
  await os.home(app);
  await app.openScreen('credit_note');
  await app.waitText('Credit Note Voucher List');
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Credit Note Voucher');
  await app.sleep(2);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]', { note: 'Line 1: Account' });
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, party);
  await digits(app, '#txt-crAmount-0', amount);
  await app.press('Enter', { target: '#txt-crAmount-0', note: `Cr ${amount}` });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  await os.adjRefType(app, 'Agst Ref');
  await os.adjTick(app, bill);
  await os.adjSave(app);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2' });
  await pickLedger(app, drLedger);
  await app.press('F10', { note: 'Save the credit note' });
  await app.waitText('Format');
  await app.click('role=button:Close', { insideModal: true, optional: true });
  await app.sleep(2);
  await os.home(app);
}

/**
 * P.D.Cheques /Cash receipt (/transaction/voucher/pdc-receipt/63, backend/knowledge/accounts.yaml): Cr the party `amount`
 * -> Bill Adjustment 'Agst Ref' on the bill -> F10 -> Save. TODO live: the cheque no. / date cells and the screen title.
 */
export async function pdcReceipt(app: App, party: string, amount: number, bill: string): Promise<void> {
  await os.home(app);
  await app.goto('/transaction/voucher/pdc-receipt/63');
  await app.sleep(5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, party);
  await digits(app, '#txt-crAmount-0', amount);
  await app.press('Enter', { target: '#txt-crAmount-0', note: `Cr ${amount}` });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  await os.adjRefType(app, 'Agst Ref');
  await os.adjTick(app, bill);
  await os.adjSave(app);
  await app.press('F10', { note: 'Save the PDC receipt' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await os.home(app);
}

/**
 * Open the saved bill, change its party (Space on Party -> the other party) and save. A confirmation that asks to
 * type SURE is answered (TODO live: its box and button).
 */
export async function changeBillParty(app: App, no: string, party: string): Promise<string> {
  await os.openBill(app, no);
  await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
  await app.press('Space', { note: 'Space: party list' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await os.pickParty(app, party);
  await app.sleep(1.5);
  const ask = await modalText(app);
  if (/sure/i.test(ask)) {
    await app.fill('xpath=((//ngb-modal-window)[last()]//input[not(@type="checkbox")])[1]', 'SURE', { insideModal: true, note: 'Type SURE' });
    await app.click('xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"])[1]', { insideModal: true, note: 'Confirm' });
    await app.sleep(2);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is now ${party}` });
  await os.saveBill(app, { updated: true });
  return ask;
}

/** Sale > Challan (Alt+C): party (created), QA_Item_Exempt for `amount`, F10. Returns the challan no. TODO live. */
export async function saleChallan(app: App, party: string, amount: number): Promise<string> {
  await os.home(app);
  await app.press('Alt+c', { note: 'New Sale Challan (Alt+C)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await createPartyEx(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await os.itemLine(app, amount);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'challanNo', { note: 'Challan No.' });
  for (let i = 0; i < 3 && !(await os.seen(app, 'Successfully')); i++) {
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true, note: 'Mode Of Payment: SAVE' });
  }
  await app.waitText('Saved Successfully');
  await app.sleep(2);
  await os.home(app);
  return no;
}

/**
 * Purchase > Return: supplier, QA_Item_Exempt for `amount`, saved; then saved again with Tab (as the reviewer's sale
 * return flow) -> Bill Adjustment 'Agst Ref' -> the purchase bill of `billAmount` -> F10. TODO live: the whole
 * purchase-return path (menu entry 'Return', 'Returns of Bills' window, Tab save) is not recorded.
 */
export async function purchaseReturnAgst(app: App, supplier: string, amount: number, billAmount: number): Promise<void> {
  await ps.purchaseMenu(app, 'Return');
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await ps.pickParty(app, supplier);
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { optional: true, insideModal: true, note: 'Close Bill Details: manual return' });
  await ps.closePendingWindow(app);
  await ps.pickItem(app, os.ITEM);
  await ps.cell(app, 'quantity', amount / os.RATE);
  await ps.cell(app, 'salePurchaseRate', os.RATE);
  const said = await os.tabSave(app);
  if (!(await os.seen(app, 'Bill Adjustment'))) throw new Error(`Bill Adjustment did not open for the purchase return. App said: ${said || '(nothing)'}`);
  await os.adjRefType(app, 'Agst Ref');
  const row = (await os.adjRows(app)).find((r) => r.invoice === billAmount);
  if (!row) throw new Error(`Bill Adjustment of the return has no bill of ${billAmount}`);
  await os.adjTick(app, row.ref);
  await os.adjSave(app);
  await os.home(app);
}

// ------------------------------------------------------------------------------------------------ chemist / patient

export const PATIENT = 'Sample Patient';

/**
 * QA GST Chemist sale bill (steps of the live-passing tests/sales/TC_038 as in invoiceDesign.saveSaleBill): party,
 * patient, `qty` x QA_Item_GST12, F10 -> Mode Of Payment SAVE (unpaid). Returns Bill No. and Invoice Value.
 * `create`: the party is made first.
 */
export async function chemistBill(app: App, party: string, qty: number, opts: { create?: boolean; patient?: string } = {}): Promise<{ no: string; value: number }> {
  const patient = opts.patient ?? PATIENT;
  await os.home(app);
  await app.ensureSetting('M.R Required In Sale? = No');
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  if (opts.create) await createPartyEx(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText(patient, { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.fill('#txt-unitToEnteredValue-0', qty);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert (below cost): Yes' });
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const value = os.num(await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText().catch(() => ''));
  await app.note(`Bill ${no}: Invoice Value ${value}`);
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
  await app.sleep(4);
  await os.home(app);
  return { no, value };
}

/** Mobile number of a patient, read from the PATIENT LIST window of a new bill (a 10-digit cell of its row). TODO live. */
export async function patientMobile(app: App, patient = PATIENT): Promise<string> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.press('Escape', { note: 'Close Select Party' });
  await app.sleep(1);
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  const mob = await app.page.evaluate((p) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    const r = m && [...m.querySelectorAll('[role=row]')].find((x) => ((x as HTMLElement).innerText || '').includes(p));
    const c = r && [...r.querySelectorAll('[col-id]')].map((x) => ((x as HTMLElement).innerText || '').trim()).find((t) => /^\d{10}$/.test(t));
    return c || '';
  }, patient);
  await app.note(`${patient}: mobile ${mob || '(not found)'}`);
  await os.home(app);
  return mob;
}
