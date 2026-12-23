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
import { spinnerVisible } from './settle';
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
  let create = !!opts.create;
  if (!create) {
    // Live 21-Dec-2026 (FE_OS_043, login 2): the new QA GST Billing General has no QA_Supplier_Reg. Missing test data is
    // made, not the case changed: when the search finds no row the supplier is created here (Sundry Creditors).
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
    await app.sleep(2.5);
    const row = app.page.locator(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`).first();
    create = !(await row.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false));
    if (create) {
      // made with outstandingMoreSteps.createSupplier (live-used from the purchase Select Party window), then picked
      await app.note(`${supplier} is not in the company: it is created now (Create/F2, Sundry Creditors)`);
      const om = await import('./outstandingMoreSteps');
      await om.createSupplier(app, supplier);
    }
    await ps.pickParty(app, supplier);
  } else {
    await createPartyEx(app, supplier, { creditor: true });
    // Live 22-Dec-2026 (FE_OS_076, login 2): after the new supplier is picked the purchase asks 'How would you like to
    // create your purchase bill?' - Start Manual Entry (as ps.pickParty does for an existing supplier)
    await app.sleep(2);
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
    await app.sleep(2);
  }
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
  // Live 18-Dec-2026 (FE_OS_051): the long party list was still loading when the party's row was drawn, and the
  // double-click on it then timed out (60 s). Wait for the list to load, and always search so the row is on screen.
  await untilLoaded(app);
  for (let t = 0; t < 3; t++) {
    if (t) await app.fill('input#SearchBox >> visible=true', '', { optional: true, note: 'Clear the search' });
    await app.fill('input#SearchBox >> visible=true', party, { optional: true, note: `Search ${party}` });
    await app.sleep(2.5);
    await untilLoaded(app);
    if (await app.page.locator(partyCell(party)).count()) break;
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

/** Wait (up to 90 s) until MargBooks' loading spinner is gone. */
export async function untilLoaded(app: App): Promise<void> {
  for (let w = 0; w < 90000 && (await spinnerVisible(app.page)); w += 500) await app.page.waitForTimeout(500);
}

/**
 * Tick the select-all box of the open party list (left of the 'Ledger Name' header). Live 18-Dec-2026 (FE_OS_050
 * rerun): the box is on screen (screenshot) but no '.ag-header ... checkbox' locator became visible within 5 s - the
 * header's own input is drawn by the grid's custom header. The box is found by position: the checkbox-like element
 * (input[type=checkbox] or an element whose class has 'checkbox') with a real size inside the header row that holds
 * 'Ledger Name'; it is clicked at its centre. The number of ticked rows is logged.
 */
export async function tickAllInList(app: App, inModal = false): Promise<void> {
  const box = await app.page.evaluate((inModal) => {
    const vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? r : null; };
    // the header row: the visible header cell naming the ledger, else the first visible header cell
    const modals = [...document.querySelectorAll('ngb-modal-window')].filter((m) => vis(m));
    const scope: ParentNode = inModal && modals.length ? modals[modals.length - 1] : document;
    const heads = [...scope.querySelectorAll('[role=columnheader], .ag-header-cell, th')].filter((h) => vis(h) && (inModal || !h.closest('ngb-modal-window')));
    const head = heads.find((h) => /ledger\s*name/i.test((h as HTMLElement).innerText || '')) || heads[0];
    if (!head) return null;
    const hr = head.getBoundingClientRect();
    // Live 21-Dec-2026 (FE_OS_050 run 2, payable list opened by URL with the side menu open): a checked box of the side
    // menu lay in the header's band and was clicked. Only boxes inside the list's own grid are taken.
    const grid = head.closest('.ag-root-wrapper, table') as HTMLElement | null;
    const gl = grid ? grid.getBoundingClientRect().left : 0;
    const cands = [...scope.querySelectorAll('input[type=checkbox], [class*="checkbox"], [role=checkbox]')]
      .map((e) => ({ e, r: vis(e) })).filter((x) => x.r && x.r.top < hr.bottom && x.r.bottom > hr.top && x.r.right <= hr.right + 2 && x.r.left >= gl - 2)
      .sort((a, b) => (a.r!.width * a.r!.height) - (b.r!.width * b.r!.height));
    const c = cands[0];
    return c ? { x: c.r!.left + c.r!.width / 2, y: c.r!.top + c.r!.height / 2, what: `${c.e.tagName}.${(c.e as HTMLElement).className}` } : null;
  }, inModal);
  if (!box) throw new Error('The list has no select-all box in its header row');
  await app.note(`Select-all box: ${box.what} at ${Math.round(box.x)},${Math.round(box.y)}`);
  await app.page.mouse.click(box.x, box.y);
  await app.sleep(1.5);
  const ticked = await app.page.locator('xpath=//div[@role="row"][contains(@class,"ag-row-selected")] | //input[@type="checkbox"][@checked]').count();
  await app.note(`Rows ticked (visible): ${ticked}`);
}

/**
 * Total of the Outstanding Receivable / Payable report for ALL parties, as the sheet says: open the party list
 * (Alt+O 'Ledger Master : Outstanding Receivable Report', or /partymaster/outstanding-payable-report), wait for it to
 * load, tick all parties (header checkbox), Enter (the report of the ticked parties), F9 Summarised List, read the
 * total of the bottom (Grand Total) row. Live 18-Dec-2026 (FE_OS_050): F9 on the party list itself gave no total, and
 * /report/outstanding/payable opened an empty report (no party ticked). The headers and the bottom row are logged.
 */
export async function allPartiesTotal(app: App, kind: 'receivable' | 'payable', shot?: string): Promise<string> {
  await os.home(app);
  if (kind === 'receivable') {
    await app.press('Alt+o', { note: 'Outstanding Receivable Ledger Wise (Alt+O)' });
    await app.waitText('Outstanding Receivable Report');
  } else {
    await app.goto('/partymaster/outstanding-payable-report');
    await app.waitText('Outstanding Payable Report');
  }
  await app.sleep(3);
  await untilLoaded(app);
  await tickAllInList(app);
  await app.press('Enter', { note: 'Enter: report of the ticked parties' });
  await app.sleep(4);
  await untilLoaded(app);
  await app.press('F9', { note: 'F9 Summarised List' });
  await app.sleep(4);
  await untilLoaded(app);
  if (shot) await app.screenshot(shot);
  const info = await app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter(vis)
      .map((h) => ({ id: h.getAttribute('col-id') || '', text: ((h as HTMLElement).innerText || '').trim() }));
    const bottom = [...document.querySelectorAll('.ag-floating-bottom [role=row], #trialBalFoot [role=row]')].filter(vis);
    const cells = bottom.length ? [...bottom[bottom.length - 1].querySelectorAll('[col-id]')]
      .map((c) => ({ id: c.getAttribute('col-id') || '', text: ((c as HTMLElement).innerText || '').trim() })) : [];
    return { heads, cells, title: (document.querySelector('.page-title, h4, h5') as HTMLElement | null)?.innerText || '' };
  });
  await app.note(`${kind} all parties: headers ${JSON.stringify(info.heads)}; bottom row ${JSON.stringify(info.cells)}`);
  const want = info.heads.find((h) => /balance|outstanding/i.test(h.text));
  let cell = want ? info.cells.find((c) => c.id === want.id && /\d/.test(c.text)) : undefined;
  if (!cell) cell = [...info.cells].reverse().find((c) => /\d/.test(c.text));
  return cell ? cell.text : '';
}

/** Trial Balance group row (Debit / Credit), scrolling the grid until the row is drawn (ag-grid draws visible rows only). */
export async function trialBalanceGroupScrolled(app: App, group: string): Promise<{ debit: string; credit: string }> {
  await os.home(app);
  await app.goto('/report/trialbalance/tb-group');
  await app.waitText('Trial Balance');
  await app.sleep(4);
  await untilLoaded(app);
  await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { optional: true });
  await app.sleep(3);
  const got = await app.page.evaluate(async (g) => {
    const v = [...document.querySelectorAll('.ag-body-viewport')].find((e) => (e as HTMLElement).getClientRects().length) as HTMLElement | undefined;
    const find = () => {
      const r = [...document.querySelectorAll('[role=row]')].find((x) => [...x.querySelectorAll('[role=gridcell], [col-id]')]
        .some((c) => (((c as HTMLElement).innerText || c.textContent || '').trim().split('\n')[0] || '').trim() === g));
      if (!r) return null;
      const t = (id: string) => ((r.querySelector(`[col-id="${id}"]`) as HTMLElement | null)?.innerText || '').trim();
      return { debit: t('Debit'), credit: t('Credit') };
    };
    let f = find();
    // live 18-Dec-2026 (FE_OS_050 rerun): 'Sundry Debtors' was missed with 200 px / 300 ms steps (Sundry Creditors found):
    // smaller steps, longer waits, two passes
    for (let pass = 0; pass < 2 && !f && v; pass++) {
      for (let y = 0; !f && y <= v.scrollHeight; y += 120) { v.scrollTop = y; await new Promise((res) => setTimeout(res, 500)); f = find(); }
    }
    return f;
  }, group);
  await app.note(`Trial Balance ${group}: ${got ? `Debit ${got.debit || '-'} Credit ${got.credit || '-'}` : 'row not found'}`);
  return got || { debit: '', credit: '' };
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
  // live 18-Dec-2026 (FE_OS_070): the app names the open last bucket '>= 366' (bucketHead already knew this form)
  return heads.filter((h) => /^\D{0,12}\d+\s*(-|to)\s*\d+\D{0,12}$|^\D{0,12}\d+\s*(\+|and above|above)|^\s*(>=|>|≥)\s*\d+\s*$/i.test(h));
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
  if (kind === 'Excel') {
    await app.download(sel, { note: `${kind} export`, timeoutMs: 90000 });
    return String(app.vars.download ?? '');
  }
  // Live 18-Dec-2026 (FE_OS_060 rerun): the PDF icon opens a 'Print Configuration' window first (Print As, Style, Print
  // Column, button 'Print Current View'); the PDF comes after that button - as a download, or in a new tab. Both are
  // caught; a new tab's PDF is fetched with the page's own session and saved beside the other downloads.
  const page = app.page;
  await app.click(sel, { note: 'PDF icon' });
  await app.sleep(2);
  const dir = path.join(app.outDir, 'downloads');
  fs.mkdirSync(dir, { recursive: true });
  const pagesBefore = new Set(page.context().pages());
  const framesBefore = new Set(page.frames());
  let dlFile: import('@playwright/test').Download | null = null;
  const onDl = (d: import('@playwright/test').Download) => { dlFile = d; };
  page.on('download', onDl);
  if (await app.page.getByText('Print Configuration').first().isVisible().catch(() => false)) {
    await app.screenshot('pdf_print_configuration');
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Print Current View"]', { insideModal: true, note: 'Print Configuration: Print Current View' });
  }
  // the PDF can come as a download, a new tab (blob: or http) or a blob: frame/embed in the page (as the invoice
  // Preview, lib/invoiceTemplateSteps previewPdfInfo): wait up to 90 s for any of them
  const blobOf = async (): Promise<{ url: string; via: import('@playwright/test').Page } | null> => {
    for (const p of page.context().pages()) {
      if (pagesBefore.has(p)) continue;
      if (/^blob:|\.pdf/i.test(p.url())) return { url: p.url(), via: p };
      for (const f of p.frames()) if (f.url().startsWith('blob:')) return { url: f.url(), via: p };
    }
    for (const f of page.frames()) if (!framesBefore.has(f) && f.url().startsWith('blob:')) return { url: f.url(), via: page };
    const emb = await page.locator('iframe, embed, object').evaluateAll((es) => es.map((e) => (e as HTMLIFrameElement).src || (e as HTMLObjectElement).data || '')).catch(() => [] as string[]);
    const u = emb.find((x) => x.startsWith('blob:'));
    return u ? { url: u, via: page } : null;
  };
  let file = '';
  for (let t = 0; t < 90 && !file; t++) {
    if (dlFile) {
      const d = dlFile as import('@playwright/test').Download;
      file = path.join(dir, `${Date.now()}_${d.suggestedFilename()}`);
      await d.saveAs(file);
      break;
    }
    const b = await blobOf();
    if (b) {
      await app.note(`PDF opened in the browser: ${b.url}`);
      const b64 = await b.via.evaluate(async (url) => {
        const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
        let s = '';
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        return btoa(s);
      }, b.url).catch(() => '');
      if (b64) { file = path.join(dir, `${Date.now()}_export.pdf`); fs.writeFileSync(file, Buffer.from(b64, 'base64')); }
      if (b.via !== page) await b.via.close().catch(() => undefined);
      break;
    }
    await page.waitForTimeout(1000);
  }
  page.off('download', onDl);
  await app.note(`PDF export: ${file || '(no file)'}`);
  for (const t of ['Close', '×']) await app.click(`xpath=(//ngb-modal-window)[last()]//button[normalize-space()="${t}"]`, { insideModal: true, optional: true });
  return file;
}

/** Text of a downloaded Excel (every cell, rows as lines, cells joined by ' | ') or PDF, read with Python. */
export function fileText(file: string): string {
  if (!file || !fs.existsSync(file)) return '';
  // Live 18-Dec-2026 (FE_OS_060): MargBooks' Excel export '.xls' is an HTML table, not a workbook (openpyxl cannot read
  // it). Each <tr> becomes one line, its cells joined with ' | ' (the same shape as the workbook text below).
  const head = fs.readFileSync(file).subarray(0, 512).toString('utf-8').trimStart().toLowerCase();
  if (head.startsWith('<html') || head.startsWith('<!doctype') || head.startsWith('<table')) {
    const html = fs.readFileSync(file, 'utf-8');
    const ent = (t: string) => t.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&#(\d+);/g, (_m, d) => String.fromCharCode(Number(d)));
    return (html.match(/<tr[\s\S]*?<\/tr>/gi) || []).map((tr) => (tr.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/gi) || [])
      .map((c) => ent(c.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()).filter((c) => c !== '').join(' | '))
      .filter((l) => l).join('\n');
  }
  const py = fs.existsSync(path.resolve('..', '.venv', 'Scripts', 'python.exe')) ? path.resolve('..', '.venv', 'Scripts', 'python.exe') : 'python';
  const code = file.toLowerCase().endsWith('.pdf')
    // live 18-Dec-2026 (FE_OS_060): layout mode keeps one table row per line (plain mode gives one cell per line);
    // stdout is UTF-8 (the PDF has '₹')
    ? 'import sys,pypdf\nsys.stdout.reconfigure(encoding="utf-8")\nr=pypdf.PdfReader(sys.argv[1])\nprint("\\n".join((p.extract_text(extraction_mode="layout") or "") for p in r.pages))'
    : 'import sys,openpyxl\nwb=openpyxl.load_workbook(sys.argv[1],data_only=True)\nfor ws in wb.worksheets:\n  for r in ws.iter_rows(values_only=True):\n    v=[str(c) for c in r if c is not None]\n    print(" | ".join(v)) if v else None';
  // the repo .venv has no pypdf (live 18-Dec-2026): the system python (which has it, as invoiceTemplateSteps uses) is tried next
  let err = '';
  for (const exe of [...new Set([py, 'python'])]) {
    try {
      return execFileSync(exe, ['-I', '-c', code, file], { encoding: 'utf-8' });
    } catch (e) {
      err = String(e).slice(0, 160);
    }
  }
  return `(could not read ${file}: ${err})`;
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
  // Live 18-Dec-2026 (FE_OS_055 rerun): the screen opens straight into a 'Select Party' window (all 239 ledgers) over the
  // page; the words 'Edit Outstanding' are not on screen then. Wait for that window, search the party in it, Enter.
  await app.waitText('Select Party');
  await app.sleep(2);
  await untilLoaded(app);
  await app.fill('xpath=(//ngb-modal-window//input[@id="SearchBox"])[last()]', party, { insideModal: true, note: `Select Party: ${party}` });
  await app.sleep(2.5);
  await untilLoaded(app);
  await app.click(`xpath=(//ngb-modal-window//div[@col-id][normalize-space()="${party}"])[1]`, { insideModal: true, note: `Party ${party}` });
  await app.press('Enter', { note: 'Open the party' });
  await app.sleep(3);
  await untilLoaded(app);
  await app.screenshot('edit_outstanding_party');
  const heads = await app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
    .filter((h) => (h as HTMLElement).getClientRects().length).map((h) => `${h.getAttribute('col-id')}=${((h as HTMLElement).innerText || '').trim()}`));
  await app.note(`Edit Outstanding of ${party}: columns ${heads.join(' | ')}`);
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
  // Live 18-Dec-2026 (FE_OS_056 rerun): goto('/mb/utillity-menu') ended on the dashboard ('Getting Started'), so the old
  // check 'label not seen' passed without the Utilities page ever being on screen. The page is opened from the side menu
  // 'Utilities & Tools', and it must be proven open (its 'Data Backup' entry, backend/knowledge/masters_admin.yaml) before
  // the absence of `label` means anything.
  await os.home(app);
  await app.click('xpath=(//*[self::a or self::span or self::li or self::div][normalize-space()="Utilities & Tools"])[last()]', { note: 'Side menu: Utilities & Tools' });
  await app.sleep(4);
  await untilLoaded(app);
  if (!(await os.seen(app, 'Data Backup'))) {
    await app.goto('/mb/utillity-menu');
    await app.sleep(4);
    await untilLoaded(app);
  }
  await app.screenshot('utilities_menu');
  await app.note(`Utilities page: ${app.page.url()}`);
  if (!(await os.seen(app, 'Data Backup'))) throw new Error("The Utilities & Tools page did not open (no 'Data Backup' entry on screen)");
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
  // live 22-Dec-2026 (FE_OS_074 runs 1-2): after the party change F10 did not save (no 'Updated' in 60 s), and in run 2
  // os.saveBill's name-box filler then took 'Cash Customer' and moved the bill to Cash Account (fail_step_123). The
  // reviewer's remark: a modified sale bill is saved with Tab - so Tab-save here (Bill Adjustment answered with Save)
  // and fail with what the app said when it does not save
  const said = await os.tabSave(app);
  await app.note(`Save after the party change (Tab): ${said || '(no message)'}`);
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app);
  await app.sleep(2);
  await app.screenshot('FE_OS_074_after_party_save');
  const party2 = await app.page.locator('[formcontrolname="ledgerName"]').inputValue().catch(() => '');
  if (!/Updated Successfully|Saved Successfully/i.test(said) && party2.trim() === party) {
    throw new Error(`The bill with the changed party (${party}) did not save with Tab either; app said: ${said || '(nothing)'}`);
  }
  await os.home(app);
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
  // live 22-Dec-2026 (FE_OS_076-2): the new return first shows 'How would you like to create your purchase bill?'
  // (fail_step_124); Select Party comes after 'Start Manual Entry'
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  if (!(await app.page.getByText('Select Party').first().isVisible().catch(() => false))) {
    await app.click('[formcontrolname="ledgerName"]', { optional: true, note: 'Party box' });
    await app.press('Space', { optional: true, unlessText: 'Select Party', note: 'Open Select Party' });
  }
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
  await ensureGst12(app);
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
  // with one batch the app may take it by itself (no 'Closing Qty.' window, as chemistItemSale saw live 18-Dec-2026)
  for (let t = 0; t < 8 && !(await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)); t++) await app.sleep(1);
  if (await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)) {
    await app.sleep(1);
    await app.press('Enter', { note: 'Take the batch' });
  } else {
    await app.note('No batch window: the only batch was taken by the app');
  }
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
  // live 22-Dec-2026 (FE_OS_065-2): a new patient has no doctor and F10 stopped at the required Doctor Name (fail_step_184)
  await ensureDoctor(app);
  // live 22-Dec-2026 (FE_OS_065-3): after the doctor is taken the focus goes on and 'Select Item' opens; F10 does
  // nothing inside it (fail_step_207) - close it first
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true, note: 'Close Select Item (opened after the doctor)' });
  await app.sleep(1);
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
  await app.sleep(2);
  // live 22-Dec-2026 (FE_OS_063-2): Esc left the party empty and the Patient click reopened Select Party
  // (fail_step_155) - the same as FE_OS_064/065, so the party is chosen with closeSelectParty (Cash Account)
  await closeSelectParty(app);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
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

// ------------------------------------------------------------------------------------------------ added 17-Dec-2026 (FE_OS review fixes)
// New functions only: the ones above are unchanged.

/**
 * Patient `name` in Master > Other Master > Patient (/chemist/patient): created (Create/F2: Mobile, Name, F10) only when
 * the list search does not show it. Steps as the live-passing masters/TC_CHEM_083 ensureMaster.
 * Why (live 17-Dec-2026, FE_OS_064/065): picking the shared 'Sample Patient' in a sale bill switches the bill's party to
 * 'Sample Ledger', so a run needs its own patient.
 */
export async function ensurePatient(app: App, name: string): Promise<void> {
  const rows = () => app.page.evaluate((n) => [...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => r.getClientRects().length).some((r) => ((r as HTMLElement).innerText || '').includes(n)), name);
  const search = async () => {
    await app.goto('/chemist/patient');
    await wait(app, 4000);
    await untilLoaded(app);   // live 18-Dec-2026 (FE_OS_064 rerun): the patient list loads slowly; search only once it is loaded
    await app.click('#SearchBox');
    for (const ch of name) await app.press(ch);
    await untilLoaded(app);
    for (let t = 0; t < 40 && !(await rows()); t++) await wait(app, 500);
  };
  await search();
  if (await rows()) { await app.note(`precondition: patient ${name} is there`); return; }
  await app.note(`precondition: patient ${name} is missing, creating it`);
  await app.press('F2', { note: 'Create/F2 Patient' });
  await app.waitText('Create Patient');
  await wait(app, 2000);
  await app.fill('#txtMobileNo', '{{mobile}}', { insideModal: true, note: 'Patient Mobile' });
  await app.fill('#txtName', name, { insideModal: true, note: `Patient Name ${name}` });
  const toastsP = os.watchToasts(app);
  await app.press('F10', { note: 'Save the patient' });
  await wait(app, 4000);
  await app.screenshot('patient_after_save');
  await app.note(`After saving the patient: ${(await toastsP()) || '(no message)'}`);
  if (await app.page.getByText('Create Patient').first().isVisible().catch(() => false)) {
    await app.press('Escape');
    await wait(app, 1500);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await wait(app, 1500);
  }
  await search();
  if (!(await rows())) throw new Error(`Patient ${name} was not created`);
  await os.home(app);
}

/** In the open sale bill: Patient (Space) > PATIENT LIST > search `name` > its row > Enter. */
export async function pickPatient(app: App, name: string): Promise<void> {
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await wait(app, 2000);
  await app.click('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', { insideModal: true, optional: true });
  for (const ch of name) await app.press(ch);
  await wait(app, 2500);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="row"][.//div[normalize-space()="${name}"]]`, { insideModal: true, note: `Patient ${name}` });
  await app.press('Enter', { optional: true, ifText: 'PATIENT LIST' });
  await wait(app, 2500);
}

/**
 * As chemistBill, but with the run's own patient (pickPatient) and a check that the bill's party is still `party`
 * after the patient is chosen.
 */
export async function chemistBillFor(app: App, party: string, patient: string, qty: number, opts: { create?: boolean } = {}): Promise<{ no: string; value: number }> {
  await ensureGst12(app);
  await os.home(app);
  await app.ensureSetting('M.R Required In Sale? = No');
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  if (opts.create) await createPartyEx(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await partyThenPatient(app, party, patient);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  // with one batch the app may take it by itself (no 'Closing Qty.' window, as chemistItemSale saw live 18-Dec-2026)
  for (let t = 0; t < 8 && !(await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)); t++) await app.sleep(1);
  if (await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)) {
    await app.sleep(1);
    await app.press('Enter', { note: 'Take the batch' });
  } else {
    await app.note('No batch window: the only batch was taken by the app');
  }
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
  // live 22-Dec-2026 (FE_OS_065-2): a new patient has no doctor and F10 stopped at the required Doctor Name (fail_step_184)
  await ensureDoctor(app);
  // live 22-Dec-2026 (FE_OS_065-3): after the doctor is taken the focus goes on and 'Select Item' opens; F10 does
  // nothing inside it (fail_step_207) - close it first
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true, note: 'Close Select Item (opened after the doctor)' });
  await app.sleep(1);
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
  await app.sleep(4);
  await os.home(app);
  return { no, value };
}

/**
 * Opening Balance Dr of the open Create Ledger window and its bill-wise rows. Live 17-Dec-2026 (FE_OS_070): Enter on
 * #txtOpeningBalance only moves to the Dr/Cr box (no window); the bill-wise window (AddOpeningBalanceLedger) is opened
 * from the Dr/Cr box (createledger.component.ts addOpeningBalance, focus returns to ddlIsDebitCredit). The window's
 * column headers are logged; Date / Bill No / Amount are found by loose header names.
 */
export async function openingBalanceBillWise(app: App, o: NonNullable<PartyOpts['opening']>): Promise<void> {
  await app.press('Control+a', { target: '#txtOpeningBalance' });
  await app.fill('#txtOpeningBalance', o.amount, { insideModal: true, note: `Opening Balance ${o.amount} Dr` });
  const before = await app.page.locator(`${MODAL}:visible`).count();
  await app.press('Enter', { target: '#txtOpeningBalance', note: 'Enter: to Dr/Cr' });
  await wait(app, 1000);
  for (let t = 0; t < 3 && (await app.page.locator(`${MODAL}:visible`).count()) <= before; t++) {
    await app.press('Enter', { note: 'Enter on Dr/Cr: bill-wise Opening Balance window' });
    await wait(app, 2000);
  }
  if ((await app.page.locator(`${MODAL}:visible`).count()) <= before) throw new Error('The bill-wise Opening Balance window did not open from the Dr/Cr box');
  const heads = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    return m ? [...m.querySelectorAll('.ag-header-cell[col-id]')].map((h) => `${h.getAttribute('col-id')}=${((h as HTMLElement).innerText || '').trim()}`) : [];
  });
  await app.note(`Opening Balance window columns: ${heads.join(' | ')}`);
  // live 17-Dec-2026: the headers have no text on screen; the col-ids are 1, dDate, BillNo, Days, BillValue,
  // DebitOrCredit, BalanceAmount, DebitOrCreditBalAmt, Remark - the cells are found by col-id
  for (let i = 0; i < o.bills.length; i++) {
    const b = o.bills[i];
    if (i > 0) {
      // live 22-Dec-2026 (FE_OS_072-2): after row 1's Bill Value the grid had only row 1 (fail_step_47); the next row is
      // added by moving on through the row (Enter) or ArrowDown, so do that until the row exists
      const rowN = app.page.locator(`xpath=(//ngb-modal-window)[last()]//div[@row-index="${i}"]//div[@col-id="BillNo"]`);
      for (let t = 0; t < 8 && !(await rowN.count()); t++) {
        await app.press(t < 6 ? 'Enter' : 'ArrowDown', { note: `Add row ${i + 1} of the Opening Balance grid` });
        await wait(app, 800);
      }
      await app.note(`Row ${i + 1} of the Opening Balance grid: ${(await rowN.count()) ? 'there' : 'NOT added'}`);
    }
    if (b.daysAgo) await gridCellId(app, i, 'dDate', daysAgo(b.daysAgo));
    await gridCellId(app, i, 'BillNo', b.no);
    await gridCellId(app, i, 'BillValue', b.amount);
    // live 22-Dec-2026 (FE_OS_072-3): the app put the WHOLE opening (1,500) in row 1's Balance Amount (window Balance
    // 0.00), and row 2 then could not be edited (fail_step_48) - each bill's Balance Amount is typed as its value
    if (o.bills.length > 1) {
      // a failed step stops the run, so the cell is opened directly and typed into only when its box is there
      const cell = app.page.locator(`xpath=((//ngb-modal-window)[last()]//div[@row-index="${i}"]//div[@col-id="BalanceAmount"])[1]`);
      await cell.dblclick().catch(() => {});
      await wait(app, 800);
      if (await cell.locator('input').count()) await gridCellId(app, i, 'BalanceAmount', b.amount);
      else await app.note(`Balance Amount of row ${i + 1}: no edit box (not editable)`);
    }
  }
  await app.press('F10', { note: 'Opening Balance: F10 Save' });
  await wait(app, 2000);
}

/** As createPartyEx (Bill By Bill debtor) with the bill-wise opening of openingBalanceBillWise; ends on the dashboard. */
export async function newLedgerWithOpening(app: App, party: string, opening: NonNullable<PartyOpts['opening']>): Promise<void> {
  await os.newSaleBill(app);
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, note: 'Mobile No. 1 (mandatory)' });
  await openingBalanceBillWise(app, opening);
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

/** Type a value into the cell `colId` of row `row` of the grid in the last open window. */
export async function gridCellId(app: App, row: number, colId: string, value: string | number): Promise<void> {
  const cell = `xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${colId}"])[1]`;
  await app.dblclick(cell, { insideModal: true, note: `row ${row + 1} ${colId}` });
  await app.sleep(0.8);
  const input = `${cell}//input`;
  await app.press('Control+a', { target: input });
  await app.fill(input, value, { insideModal: true, note: `${colId} = ${value}` });
  await app.press('Enter', { target: input });
  await app.sleep(1);
}

/**
 * A field of the report's own configuration window (the 'Configuration' button / C key of the open Outstanding report,
 * window 'Outstanding Configuration'; e.g. 'Show Overdue Bill', Control Room id 263, not in the Control Room list -
 * live 17-Dec-2026). Sets `value` in the row whose text has `field`, saves, and returns the value it had before.
 * The window text and the row's control are logged for the record.
 */
export async function setReportConfig(app: App, field: string, value: string): Promise<string> {
  // Live 18-Dec-2026 (FE_OS_071): 'Configuration' is an entry of the Shortcut Keys panel at the right of the report (not a
  // <button>); the 'c' key opened nothing and waitText('Configuration') matched the panel itself. Click the entry by its
  // text and wait for a window (ngb-modal-window) to open.
  // Live 18-Dec-2026 (FE_OS_071 rerun): the click on the panel entry worked, but no ngb-modal-window opened - the
  // configuration may open as another kind of window/panel. So: click the entry (role button first, then by text), take
  // a screenshot, and wait for the FIELD itself to be on screen anywhere; the row and its Save are then found around it.
  const open0 = await app.page.locator(`${MODAL}:visible`).count();
  const fieldShown = () => app.page.getByText(field, { exact: false }).first().isVisible().catch(() => false);
  const tries = ['role=button[name="Configuration"]',
    'xpath=(//*[self::button or self::a or self::div or self::span or self::li][normalize-space()="Configuration"][not(ancestor::ngb-modal-window)])[last()]'];
  for (const sel0 of tries) {
    if (await fieldShown()) break;
    await app.click(sel0, { optional: true, timeoutMs: 5000, note: 'Report Configuration (Shortcut Keys panel)' });
    for (let t = 0; t < 20 && !(await fieldShown()); t++) await wait(app, 500);
  }
  await app.screenshot('report_configuration');
  const modalNow = (await app.page.locator(`${MODAL}:visible`).count()) > open0;
  await app.note(`Configuration opened: ${modalNow ? 'window' : 'no ngb window'}; '${field}' on screen: ${await fieldShown()}; text: ${(modalNow ? await modalText(app) : '').slice(0, 600)}`);
  if (!(await fieldShown())) throw new Error(`The report Configuration did not show '${field}'`);
  await wait(app, 1500);
  const scope = modalNow ? '(//ngb-modal-window)[last()]' : '';
  // live 18-Dec-2026 (FE_OS_071): the 'Outstanding Configuration' side panel lists label + select pairs: the row is the
  // nearest ancestor of the label (exact text) that also holds a select / checkbox
  const row = app.page.locator(`xpath=(${scope}//*[normalize-space(text())="${field}"]/ancestor::*[.//select or .//input[@type="checkbox"]][1])[last()]`);
  if (!(await row.count())) throw new Error(`The report Configuration has no row '${field}'`);
  const sel = row.locator('select').first();
  let before = '';
  if (await sel.count()) {
    before = (await sel.evaluate((e: HTMLSelectElement) => e.options[e.selectedIndex]?.text || '')).trim();
    await sel.selectOption({ label: value });
  } else {
    const box = row.locator('input[type=checkbox]').first();
    before = (await box.isChecked()) ? 'Yes' : 'No';
    if ((before === 'Yes') !== /^(yes|true|y)$/i.test(value)) await box.click();
  }
  await app.note(`${field}: ${before} -> ${value}`);
  // the side panel has no Save button (seen live): a Save / OK is pressed only when there is one; the panel is then closed
  await app.click(`xpath=(${scope}//button[contains(normalize-space(),"Save") or normalize-space()="OK" or normalize-space()="Ok"])[last()]`, { insideModal: modalNow, optional: true, timeoutMs: 3000, note: 'Save the configuration (when there is a button)' });
  await wait(app, 2000);
  const after = (await sel.count()) ? (await sel.evaluate((e: HTMLSelectElement) => e.options[e.selectedIndex]?.text || '')).trim() : '';
  await app.note(`${field} now: ${after || '(checkbox)'}`);
  await app.click('xpath=(//*[contains(normalize-space(),"Outstanding Configuration")]/ancestor::*[.//*[normalize-space()="×" or normalize-space()="x" or contains(@class,"close")]][1]//*[normalize-space()="×" or contains(@class,"close")])[last()]', { optional: true, timeoutMs: 3000, note: 'Close the configuration panel' });
  await wait(app, 1500);
  for (const t of ['Yes', 'OK', 'Ok']) await app.click(`xpath=(//ngb-modal-window)[last()]//button[normalize-space()="${t}"]`, { insideModal: true, optional: true });
  await wait(app, 3000);
  return before;
}

/**
 * Party and patient on the open new sale bill. Live 17-Dec-2026: choosing a patient sets the bill's party to the
 * patient's ledger ('Sample Patient' -> 'Sample Ledger', a new patient -> 'Cash Account'), so the party is chosen again
 * after the patient (party box -> Space -> Select Party), then both are checked.
 */
export async function partyThenPatient(app: App, party: string, patient: string): Promise<void> {
  await pickPatient(app, patient);
  const now = await app.page.locator('[formcontrolname="ledgerName"]').inputValue().catch(() => '');
  await app.note(`Party after choosing the patient: ${now}`);
  if (now.trim() !== party) {
    await app.click('[formcontrolname="ledgerName"]', { note: 'Party box' });
    await app.press('Space', { optional: true, unlessText: 'Select Party', note: 'Open Select Party' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  const pat = await app.page.locator('[formcontrolname="PatientName"]').inputValue().catch(() => '');
  await app.note(`Patient after choosing the party again: ${pat}`);
  if (!pat.includes(patient)) await pickPatient(app, patient);
}

/**
 * Leave the Select Party window of a new chemist sale bill with the party a new patient gets anyway.
 * Live 17-Dec-2026: choosing a new patient sets the party to 'Cash Account'. Live 18-Dec-2026 (FE_OS_064/065 reruns):
 * closing Select Party with Esc leaves the party empty, and the click on the Patient box then opens Select Party again
 * (screenshot fail_step_68: Select Party over the bill), so the patient list never opens. So the party is chosen here:
 * 'Cash Account', the party the app itself sets for a new patient; the bill's party is still read and reported after
 * the patient is chosen.
 */
export async function closeSelectParty(app: App): Promise<void> {
  await os.pickParty(app, 'Cash Account');
  const open = () => app.page.locator('xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]').first().isVisible().catch(() => false);
  if (await open()) throw new Error('The Select Party window is still open after choosing Cash Account');
}

/**
 * Doctor Name of the open chemist bill. Live 18-Dec-2026 (FE_OS_064 rerun): a new patient has no doctor, and F10 then
 * stops at the empty, required Doctor Name box (red mark; screenshot fail_step_122) - QA GST Chemist has 'Patient &
 * Doctor Name Y-must'. When the box is empty the shared QA doctor 'Sample Doctor' (used by TC_CACC_062) is picked from
 * the Doctor List (Space), as tests/masters/TC_CHEM_078 opens it.
 */
export async function ensureDoctor(app: App, doctor = 'Sample Doctor'): Promise<void> {
  const box = '[formcontrolname="DoctorName"] >> visible=true >> nth=-1';
  const now = (await app.page.locator(box).inputValue().catch(() => '')).trim();
  if (now) { await app.note(`Doctor Name already ${now}`); return; }
  await app.click(box, { note: 'Doctor Name' });
  await app.press('Space', { target: box, note: 'Spacebar: Doctor List' });
  await app.waitText('Doctor List');
  await app.sleep(1.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', { insideModal: true, optional: true });
  for (const ch of doctor) await app.press(ch);
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="row"][.//div[normalize-space()="${doctor}"]]`, { insideModal: true, note: `Doctor ${doctor}` });
  await app.press('Enter', { note: 'Take the doctor' });
  await app.sleep(2);
  await app.assertValue(box, doctor, { note: `Doctor Name is ${doctor}` });
}

/**
 * Agency (item company) `name` in Master > Inventory Master > Agency; created when missing (route /agency-master/list,
 * create /agency-master/action/create 'Create Company', field #txtCName, F10 - backend/knowledge/inventory.yaml).
 * Returns true when it was created now. Kept as QA data.
 */
export async function ensureAgency(app: App, name: string): Promise<boolean> {
  await os.home(app);
  await app.goto('/agency-master/list');
  await app.sleep(4);
  await untilLoaded(app);
  await app.fill('xpath=(//input[@id="SearchBox" or contains(@placeholder,"Search")])[1]', name, { optional: true, note: `Search agency ${name}` });
  await app.sleep(2.5);
  if (await app.page.locator(`xpath=//div[@role="gridcell"][normalize-space()="${name}"]`).count()) {
    await app.note(`TEST DATA: agency ${name} is there`);
    return false;
  }
  await app.note(`TEST DATA: agency ${name} is missing: creating it`);
  await app.goto('/agency-master/action/create');
  await app.waitText('Create Company');
  await app.sleep(2);
  await app.fill('#txtCName', name, { note: `Company name ${name}` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save the agency' });
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.note(`Agency save: ${(await toasts()) || '(no message)'}`);
  await app.screenshot('agency_created');
  await os.home(app);
  return true;
}

/**
 * QA GST Chemist credit sale of `qty` x `item` to the shared patient 'Sample Patient' (the app sets the party to its
 * own ledger 'Sample Ledger', a Sundry Debtor - live 17-Dec-2026; the doctor comes with the patient), Mode Of Payment
 * SAVE with no cash. Used where a chemist receivable is needed for a chosen item (FE_OS_059). Returns Bill No., value
 * and party.
 */
let gst12Ensured = false;
/**
 * 22-Dec-2026 (FE_OS_059 / 063, login 2): the new QA GST Chemist has no QA_Item_GST12. Missing test data is made once per
 * run (standing rule): the item ('Others', M.R.P. 120, Rate A 100), Tax Category 'GST Sale - 12%', and - when it had to
 * be created - one stock purchase with a batch so a sale can take it. Present: only looked up.
 */
export async function ensureGst12(app: App): Promise<void> {
  if (gst12Ensured) return;
  gst12Ensured = true;
  const item = 'QA_Item_GST12';
  const td = await import('./testData');
  const made = await td.ensureItem(app, item, 'Others', { mrp: 120, rateA: 100 });
  await td.ensureItemTax(app, item, 'GST Sale - 12%');
  if (made) await td.buyBatch(app, { item, batch: 'QAG12', mmyy: '1228', qty: 100, supplier: 'QA_Supplier_GST12' });
}

export async function chemistItemSale(app: App, item: string, qty: number): Promise<{ no: string; value: number; party: string }> {
  if (item === 'QA_Item_GST12') await ensureGst12(app);
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await os.pickParty(app, 'Sample Ledger');
  await pickPatient(app, 'Sample Patient');
  const party = (await app.page.locator('[formcontrolname="ledgerName"]').inputValue().catch(() => '')).trim();
  await app.note(`Party after the patient: ${party || '(empty)'}`);
  await ensureDoctor(app);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(2.5);
  // live 18-Dec-2026 (FE_OS_059): Enter right after typing took the first row (QA_Item_GST12) instead of the new item:
  // wait for the item's own row and click it first
  await app.click(`xpath=(//ngb-modal-window//div[@role="row"][.//div[normalize-space()="${item}"]])[1]`, { insideModal: true, note: `Item ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  // live 18-Dec-2026 (FE_OS_059 rerun): with one batch the app took it by itself (no 'Closing Qty.' window; a last-deals
  // strip showed) and the cursor was already on the quantity: the batch window is answered only when it opens
  for (let t = 0; t < 8 && !(await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)); t++) await app.sleep(1);
  if (await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)) {
    await app.press('Enter', { note: 'Take the batch' });
  } else {
    await app.note('No batch window: the only batch was taken by the app');
  }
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
  await app.note(`Bill ${no} (${item} x ${qty}) to ${party}: Invoice Value ${value}`);
  const prod = await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]').innerText().catch(() => '');
  await app.note(`Line 1 product: ${prod.trim()}`);
  if (!prod.includes(item)) throw new Error(`The bill line has '${prod.trim()}', not ${item}`);
  // F10: a Mode Of Payment window, or (live 18-Dec-2026, second bill) the bill is saved straight away and the Print
  // window ('Select Format') opens - then it is closed
  await app.press('F10', { note: 'F10 Save' });
  const mop = 'This is the total amount you need to collect';
  for (let t = 0; t < 30; t++) {
    if (await app.page.getByText(mop).first().isVisible().catch(() => false)) break;
    if (await app.page.getByText('Select Format').first().isVisible().catch(() => false)) break;
    await app.sleep(1);
    if (t === 10) await app.press('F10', { note: 'F10 again' });
  }
  if (await app.page.getByText(mop).first().isVisible().catch(() => false)) {
    await app.clickText('SAVE', { insideModal: true, note: 'SAVE with no cash (credit)' });
    await app.sleep(4);
  }
  if (await app.page.getByText('Select Format').first().isVisible().catch(() => false)) {
    await app.note('Saved: the Print window opened; closing it');
    await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Close")]', { insideModal: true, optional: true, note: 'Close the Print window' });
    await app.sleep(2);
  }
  await os.home(app);
  return { no, value, party };
}

/**
 * QA GST Chemist credit sale bill to a PATIENT (no ledger of its own): Alt+N, Select Party closed (Esc), Patient =
 * `patient` (the app then sets the party to the patient's ledger, 'Cash Account' for a new patient - live 17-Dec-2026),
 * `qty` x QA_Item_GST12, F10 -> Mode Of Payment SAVE with no cash (the amount stays on the patient). Returns Bill No.,
 * Invoice Value and the party the app chose. 'Manage Patient/Customer Wise Outstanding' keeps such a bill as the
 * patient's outstanding.
 */
export async function patientBill(app: App, patient: string, qty: number): Promise<{ no: string; value: number; party: string }> {
  await ensureGst12(app);
  await os.home(app);
  await app.ensureSetting('M.R Required In Sale? = No');
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await closeSelectParty(app);
  await pickPatient(app, patient);
  const party = (await app.page.locator('[formcontrolname="ledgerName"]').inputValue().catch(() => '')).trim();
  await app.note(`Party set by the patient: ${party || '(empty)'}`);
  await ensureDoctor(app);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  // with one batch the app may take it by itself (no 'Closing Qty.' window, as chemistItemSale saw live 18-Dec-2026)
  for (let t = 0; t < 8 && !(await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)); t++) await app.sleep(1);
  if (await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)) {
    await app.sleep(1);
    await app.press('Enter', { note: 'Take the batch' });
  } else {
    await app.note('No batch window: the only batch was taken by the app');
  }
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
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE with no cash (unpaid: patient outstanding)' });
  await app.sleep(4);
  await os.home(app);
  return { no, value, party };
}
