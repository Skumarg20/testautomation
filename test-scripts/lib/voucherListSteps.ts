/**
 * Voucher list amount steps (sheet D:\journallist.xlsx: TC_JVL_001-015 GST inward journal, TC_VLA_001-015 every
 * accounting voucher list). Written 28-Dec-2026 by the journal-list sheet agent; used only by those specs.
 *
 * The rule under test (code, margbookscoreapi margerpdal/VoucherDal.cs GetAccountingList, commit cfc345c97
 * "MBC-18468 Voucher list amount incorrect", 13-Oct-2026): the list's Amount (tmp_amount) of a voucher is
 *     SUM over its live lines with creditOrDebit = 2 (Cr) of  amount + shortAmount
 * i.e. the credit-side total of the voucher (= the voucher total of a balanced double entry); before the fix it was the
 * amount of the voucher's first ledger line. Party Name (tmp_ledgername) is the ledger of the first line.
 * Web list: VoucherListComponent (field tmp_amount, header '<currency symbol>   Amount', DecimalTemplate).
 *
 * GST inward entry = Journal (dataType 58) with the header select gstExpenses = 'GST Applicable'. In that mode the
 * account list shows only GST ledgers (EditLedgerSelection.openLedgerList voucherType 'gstExpense'), so the expense
 * ledger is made GST Applicable with an HSN/SAC and a 'Tax % Type' (seen live 28-Dec-2026). The Cr party with a GSTIN
 * opens the GST expense window (GSTExpenseComponent); the screen then adds the input tax lines and a round-off line
 * (voucher.component.ts prepareAccountingAfterGSTDetail, round-off = Math.round(total) - total).
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import * as om from './outstandingMoreSteps';
import * as td from './testData';

export const COMPANY = os.COMPANY; // QA GST Billing General
export const CASH = 'Cash Account';
export const SUPPLIER = 'QA_Supplier_Reg'; // registered (GSTIN, state 09) supplier of lib/qa_data.json
export const LAST = '(//ngb-modal-window)[last()]';

export type Kind = 'journal' | 'payment' | 'receipt' | 'contra' | 'debit_note' | 'credit_note';
export const LIST_TITLE: Record<Kind, string> = {
  journal: 'Journal Voucher List', payment: 'Payment Voucher List', receipt: 'Receipt Voucher List',
  contra: 'Contra Voucher List', debit_note: 'Debit Note', credit_note: 'Credit Note',
};
export const LIST_URL: Record<Kind, string> = {
  journal: '/transaction/voucher/journal/58', payment: '/transaction/voucher/payment/51', receipt: '/transaction/voucher/receipt/53',
  contra: '/transaction/voucher/contra/55', debit_note: '/transaction/voucher/debitnote/56', credit_note: '/transaction/voucher/creditnote/57',
};
export const FORM_TITLE: Record<Kind, string> = {
  journal: 'Journal Voucher', payment: 'Payment Voucher', receipt: 'Receipt Voucher',
  contra: 'Contra Voucher', debit_note: 'Debit Note', credit_note: 'Credit Note',
};

/** Money rounded to 2 decimals (the voucher grid's decimals). */
export const r2 = (x: number): number => Math.round((x + Number.EPSILON) * 100) / 100;
export const sum = (xs: number[]): number => r2(xs.reduce((s, x) => s + x, 0));
/** 1234.5 -> '1,234.50' style text is compared as numbers: '1,234.50' -> 1234.5 */
export const num = os.num;

/** After a failed app step (the specs have a clean-up block, so app steps do not throw): stop the case body here. */
let cleaning = false;
export function bail(app: App): void {
  if (app.pendingFailure && !cleaning) throw app.pendingFailure;
}

// ------------------------------------------------------------------------------------------------ ledgers

export type LedgerOpts = {
  group?: { typed: string; label: string };
  /** GST Applicable expense ledger: HSN/SAC (first offered for '99') and Tax % Type label, e.g. 'GST Purchase - 18%'. */
  gst?: { taxType: string };
  bankAccountNo?: string;
};

async function typeahead(app: App, sel: string, typed: string, label: string | null, note: string): Promise<string> {
  await app.click(sel, { note });
  await app.press('Control+a', { target: sel });
  await app.page.keyboard.type(typed, { delay: 150 });
  const opt = label
    ? `xpath=//ngb-typeahead-window//button[normalize-space()="${label}"]`
    : 'xpath=(//ngb-typeahead-window//button)[1]';
  for (let t = 0; t < 20 && !(await app.page.locator(opt).count()); t++) await app.page.waitForTimeout(400);
  await app.click(opt, { note: `${note}: ${label || 'first offered'}` });
  await app.sleep(1.5);
  return (await app.page.locator(sel).first().inputValue().catch(() => '')).trim();
}

/** Ledger Master (Alt+L) > Create (F2): a new ledger `name` (Indirect Expenses unless told), saved. */
export async function newLedger(app: App, name: string, opts: LedgerOpts = {}): Promise<void> {
  bail(app);
  const group = opts.group || { typed: 'Indirect Exp', label: 'Indirect Expenses' };
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', group.typed, { note: `Account Group ${group.label}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${group.label}"]`, { note: group.label });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', group.label);
  if (opts.gst) {
    await app.select('#ddlGSTApplicability', 'Applicable', { note: 'GST Applicable = Applicable' });
    await app.sleep(1.5);
    const hsn = await typeahead(app, '#drpHSN', '99', null, 'HSN/SAC Code');
    const tt = await typeahead(app, '#drpSaleType', opts.gst.taxType.replace(/^GST Purchase - /, ''), opts.gst.taxType, 'Tax % Type');
    await app.note(`GST ledger: HSN/SAC ${hsn}, Tax % Type ${tt}`);
    expect(tt, 'Tax % Type set').toBe(opts.gst.taxType);
  }
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', `9${String(Date.now()).slice(-9)}`);
  if (opts.bankAccountNo) {
    const acc = (await app.page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, opts.bankAccountNo);
  }
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save the ledger (F10)' });
  for (let t = 0; t < 40 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Record Saved Successfully')); t++) await app.sleep(0.5);
  const said = await toasts();
  if (!/Saved Successfully/i.test(said) && !(await os.seen(app, 'Record Saved Successfully'))) {
    await app.screenshot('ledger_not_saved');
    throw new Error(`ledger ${name} was not saved: ${said}`);
  }
  await app.sleep(2);
  await os.home(app);
}

/** The ledger exists already (Ledger Master list search), else it is created. */
export async function ensureLedger(app: App, name: string, opts: LedgerOpts = {}): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill('input#SearchBox >> visible=true', name, { note: `Search ${name}` });
  await app.sleep(3);
  const there = await app.page.locator(`xpath=//div[@col-id][normalize-space()="${name}"]`).count();
  if (there) { await app.note(`TEST DATA: ${name} exists`); await os.home(app); return; }
  await app.note(`TEST DATA: ${name} missing: creating it`);
  await newLedger(app, name, opts);
}

// ------------------------------------------------------------------------------------------------ voucher form

/** Accounting Trans. > <kind>: the '<X> List' (opens on Today). */
export async function openList(app: App, kind: Kind): Promise<void> {
  bail(app);
  await os.home(app);
  // the list routes (lib/data/screens.json): goto takes ~3 s where the menu walk took 30-45 s (live 28-Dec-2026)
  await app.goto(LIST_URL[kind], { note: `Accounting Trans. > ${FORM_TITLE[kind]} (list)` });
  await app.waitText(LIST_TITLE[kind]);
  await app.sleep(3);
}

/** Create/F2 from the list: the empty voucher form is open (account list closed). */
export async function newVoucher(app: App, kind: Kind): Promise<void> {
  await openList(app, kind);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText(FORM_TITLE[kind]);
  await app.sleep(3);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list (Cr./Dr. first)' });
  await app.sleep(1);
  // login anuj (books6), 29-Dec-2026: the Journal opened with the Date focused and an empty Voucher No. (numbered by
  // hand there) and its grid opened no account list; on ajay the number was filled (0000001) and the grid was ready.
  const vno = app.page.locator('[id^="txtVoucherNo"]:visible').first();
  if ((await vno.count()) && !(await vno.inputValue().catch(() => 'x')).trim()) {
    const n = String(Date.now()).slice(-7);
    await app.fill('[id^="txtVoucherNo"] >> visible=true', n, { note: `Voucher No. ${n} (empty on this company: numbered by hand)` });
    await app.press('Enter', { target: '[id^="txtVoucherNo"] >> visible=true' });
    await app.sleep(2);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list (Cr./Dr. first)' });
    await app.sleep(1);
  }
  if ((kind === 'payment' || kind === 'receipt') && !(await app.page.locator('.ag-header-cell[col-id="creditOrDebit"]:visible').count())) {
    // Control Room 'Is double entry required' = Yes offers a Double Entry switch on the form (TC_CACC_225)
    await app.clickText('Double Entry', { optional: true, note: 'Radio: Double Entry' });
    await app.sleep(2);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master' });
    expect(await app.page.locator('.ag-header-cell[col-id="creditOrDebit"]:visible').count(), `${FORM_TITLE[kind]} is in double entry (Cr./Dr. column shown)`).toBeGreaterThan(0);
  }
}

/** Journal header 'GST Applicable' / 'GST Not Applicable' (select gstExpenses). */
export async function setGstMode(app: App, on: boolean): Promise<void> {
  const label = on ? 'GST Applicable' : 'GST Not Applicable';
  await app.select('[formcontrolname="gstExpenses"]', label, { note: `Journal header: ${label}` });
  await app.sleep(1.5);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master' });
}

const LM = '(//ngb-modal-window[.//input[@id="SearchBox"]])[last()]';

/** A 'delete the selected Record?' confirmation over the Ledger Master window is answered No (never Yes).
 *  Live 28-Dec-2026 (GST-mode journal, Cr line): the Enter that confirms Cr./Dr. opened the account window and the same
 *  key reached its row's trash button, so the app asked to delete a ledger. */
export async function refuseDelete(app: App, settle = 0): Promise<number> {
  const ask = app.page.locator('xpath=//ngb-modal-window[.//*[contains(normalize-space(.),"delete the selected Record")]]');
  let refused = 0;
  // it comes 1-3 s late and came back up to 3 times in a row (probe 28-Dec-2026): answer No until it stays away `settle` s
  for (let quiet = 0; quiet <= settle * 2 && refused < 10;) {
    if (await ask.count()) {
      if (!refused) await app.screenshot('delete_confirmation_refused');
      await app.page.locator('xpath=//ngb-modal-window[.//*[contains(normalize-space(.),"delete the selected Record")]]//button[normalize-space()="No"]').first().click();
      refused++;
      quiet = 0;
      await app.page.waitForTimeout(700);
    } else { quiet++; if (quiet <= settle * 2) await app.page.waitForTimeout(500); }
  }
  if (refused) await app.note(`Unasked 'delete the selected Record?' confirmation answered No ${refused} time(s)`);
  return refused;
}

/** In the open Ledger Master window: search `name` (typed, the search runs on keys) and take it. */
export async function pickLedger(app: App, name: string): Promise<void> {
  bail(app);
  await app.waitText('Ledger Master');
  await refuseDelete(app, 3);
  const box = app.page.locator(`xpath=${LM}//input[@id="SearchBox"]`);
  const cell = app.page.locator(`xpath=${LM}//div[@role="gridcell"][normalize-space()="${name}"]`);
  for (let round = 0; round < 3 && !(await cell.count()); round++) {
    try { await box.click({ timeout: 8000 }); } catch { await refuseDelete(app, 3); await box.click({ timeout: 8000 }); }
    await box.fill('');
    await app.page.keyboard.type(name, { delay: 60 });
    for (let t = 0; t < 30 && !(await cell.count()); t++) await app.page.waitForTimeout(500);
  }
  await refuseDelete(app, 1);
  if (!(await cell.count())) await app.screenshot(`ledger_not_offered_${name}`);
  await app.click(`xpath=${LM}//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
  await refuseDelete(app);
}

/** Type an amount key by key (the grid editor keeps typed keys only). */
export async function digits(app: App, sel: string, amount: number): Promise<void> {
  // login anuj, 29-Dec-2026: the balancing amount was put in the box just after Ctrl+A, the keys went in front of it
  // (5900 + 5000 -> 59,005,000). So the value is read back and typed again when it is not the amount.
  const box = app.page.locator(`${sel}:visible`).first();
  for (let round = 0; round < 3; round++) {
    await app.page.waitForTimeout(round ? 800 : 300);
    if (round === 0) await app.press('Control+A', { target: sel });
    else {
      // Ctrl+A did not select there: select the text in the box itself, then clear it with Backspace
      await box.evaluate((el) => { const i = el as HTMLInputElement; i.focus(); i.select(); i.setSelectionRange(0, i.value.length); });
      await app.page.keyboard.press('Backspace');
      for (let k = 0; k < 15 && (await box.inputValue().catch(() => '')).length; k++) { await app.page.keyboard.press('End'); await app.page.keyboard.press('Backspace'); }
    }
    for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(200); }
    const v = (await box.inputValue().catch(() => '')).trim();
    if (!v || num(v) === amount) return;
    await app.note(`the amount box shows '${v}', not ${amount}: typing it again`);
  }
}

const CELL = (row: number, col: string) => `xpath=(//div[not(ancestor::ngb-modal-window)][@row-index="${row}"]//div[@col-id="${col}"])[1]`;

/** Double-entry line `row`: Cr./Dr. (its select editor), account, amount, Enter.
 *  Live 28-Dec-2026: after a line's amount + Enter the next line's Cr./Dr. select (#drp-creditOrDebit-<row>) is already
 *  open with the side the screen proposes; a click on the cell then toggles the native list, so the select is set
 *  directly and confirmed with Enter, which moves to Account and opens the Ledger Master window. */
export async function line(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  bail(app);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list to set Cr./Dr.' });
  const drp = app.page.locator(`#drp-creditOrDebit-${row}:visible`);
  if (!(await drp.count())) {
    await app.click(CELL(row, 'creditOrDebit'), { note: `Cr./Dr. of line ${row + 1}` });
    await app.sleep(0.5);
  } else await app.note(`Cr./Dr. editor of line ${row + 1} already open (${await drp.first().inputValue().catch(() => '?')})`);
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  // Live 28-Dec-2026 (probe PROBE_JVL_8): when the letter changes the proposed side, the key itself opens the account
  // list; an Enter then would take the list's highlighted ledger (a wrong ledger first, which left a stale extra row in
  // the GST Expenses Details window). So Enter only when the list did not open.
  for (let t = 0; t < 4 && !(await os.seen(app, 'Ledger Master')); t++) await app.sleep(0.5);
  if (!(await os.seen(app, 'Ledger Master'))) await app.press('Enter');
  else await app.note('The Cr./Dr. key opened the account list itself (no Enter)');
  await app.sleep(1.5);
  await refuseDelete(app);
  for (let t = 0; t < 6 && !(await os.seen(app, 'Ledger Master')); t++) await app.sleep(0.5);
  if (!(await os.seen(app, 'Ledger Master'))) {
    await app.click(CELL(row, 'ledgerLinkID'), { note: `Account of line ${row + 1}` });
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the account list' });
    for (let t = 0; t < 4 && !(await os.seen(app, 'Ledger Master')); t++) await app.sleep(0.5);
  }
  // login anuj (books6), 29-Dec-2026: neither Enter nor Space opened the list there; typing in the Account cell does
  if (!(await os.seen(app, 'Ledger Master'))) {
    await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Edit the Account cell' });
    await app.sleep(1);
    if (!(await os.seen(app, 'Ledger Master'))) {
      await app.note(`Type '${ledger.slice(0, 2)}' in the Account cell to open the account list`);
      await app.page.keyboard.type(ledger.slice(0, 2), { delay: 120 });
    }
    for (let t = 0; t < 8 && !(await os.seen(app, 'Ledger Master')); t++) await app.sleep(0.5);
    if (!(await os.seen(app, 'Ledger Master'))) await app.screenshot(`account_list_not_open_line${row + 1}`);
  }
  await pickLedger(app, ledger);
  await amount_(app, row, side === 'Dr' ? 'drAmount' : 'crAmount', amount);
}

/** Type `amount` in the Debit / Credit cell of `row` and press Enter. */
export async function amount_(app: App, row: number, col: 'drAmount' | 'crAmount', amount: number): Promise<void> {
  bail(app);
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(CELL(row, col), { note: `${col === 'drAmount' ? 'Debit' : 'Credit'} of line ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${col === 'drAmount' ? 'Debit' : 'Credit'} ${amount}` });
  await app.sleep(2);
}

export type VRow = { ledger: string; side: string; dr: number; cr: number };

/** Rows of every grid of the open voucher (outside windows), per grid: [{col-id: text}] in row-index order.
 *  Live 28-Dec-2026: the voucher's footer totals are a second grid (its one row has row-index 0 too), so rows are
 *  kept per grid root and never merged across grids. */
async function gridsOfVoucher(app: App): Promise<Record<string, string>[][]> {
  return (await app.page.evaluate(() => {
    const roots = [...document.querySelectorAll('.ag-root-wrapper')].filter((g) => !g.closest('ngb-modal-window') && (g as HTMLElement).getClientRects().length);
    return roots.map((g) => {
      const out: Record<string, Record<string, string>> = {};
      g.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (r.closest('.ag-header') || !(r as HTMLElement).getClientRects().length) return;
        const k = r.getAttribute('row-index')!;
        out[k] = out[k] || {};
        r.querySelectorAll('[col-id]').forEach((c) => {
          const inp = c.querySelector('input') as HTMLInputElement | null;
          const t = ((inp && inp.value) || (c as HTMLElement).innerText || '').trim();
          if (t) out[k][c.getAttribute('col-id')!] = t;
        });
      });
      return Object.keys(out).sort((x, y) => +x - +y).map((k) => out[k]);
    });
  })) as Record<string, string>[][];
}

/** The lines of the open voucher (main grid, not the footer grid). */
export async function voucherRows(app: App): Promise<VRow[]> {
  bail(app);
  const grids = await gridsOfVoucher(app);
  const main = grids.find((g) => g.some((r) => (r.ledgerLinkID || '').trim())) || [];
  const rows = main.filter((r) => (r.ledgerLinkID || '').trim())
    .map((r) => ({ ledger: r.ledgerLinkID.trim(), side: (r.creditOrDebit || '').split('\n')[0].trim(), dr: num(r.drAmount), cr: num(r.crAmount) }));
  await app.note(`Voucher lines: ${JSON.stringify(rows)}`);
  return rows;
}

/** Footer totals (Dr, Cr) of the open voucher: the grid whose rows carry amounts but no account. */
export async function footerTotals(app: App): Promise<{ dr: number; cr: number; text: string; drText: string; crText: string }> {
  bail(app);
  const grids = await gridsOfVoucher(app);
  const foot = grids.filter((g) => g.length && g.every((r) => !(r.ledgerLinkID || '').trim()) && g.some((r) => r.drAmount || r.crAmount)).pop() || [];
  const r = foot[0] || {};
  const drText = r.drAmount || '', crText = r.crAmount || '';
  await app.note(`Voucher footer totals: Dr '${drText}' Cr '${crText}'`);
  expect(drText || crText, 'the voucher footer totals are shown').not.toBe('');
  return { dr: num(drText), cr: num(crText), text: `${drText} / ${crText}`, drText, crText };
}

/** The Voucher No. box of the open voucher. */
export async function voucherNo(app: App): Promise<string> {
  const v = ((await app.page.locator('[id^="txtVoucherNo"] >> visible=true').first().inputValue().catch(() => '')) || '').trim();
  await app.note(`Voucher No.: ${v || '(none)'}`);
  return v;
}

/** F10 / End: save; returns the toasts + window texts. */
export const SAVED = /Saved Successfully|Updated Successfully|Select Format/i;
/** F10 save of the open voucher; returns what the screen said. Saved = the 'Saved/Updated Successfully' toast or the
 *  Print 'Select Format' window that opens only after a save (login anuj, 29-Dec-2026: the journal saved with only a
 *  warning toast 'Invoice No. Is Not In Valid Format.' and the Print window). A 'Do you want to create cheque book ?'
 *  question (Contra with a new bank ledger, anuj) is answered No. */
export async function save(app: App): Promise<string> {
  bail(app);
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: Save' });
  const said = async () => `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
  for (let t = 0; t < 30 && !SAVED.test(await said()) && !/create cheque book/i.test(await said()); t++) await app.sleep(0.5);
  for (let round = 0; round < 2 && /create cheque book/i.test(await om.windowsText(app)) && !SAVED.test(await said()); round++) {
    await app.click('xpath=//ngb-modal-window[.//*[contains(normalize-space(.),"create cheque book")]]//button[normalize-space()="No"]', { insideModal: true, note: "'Do you want to create cheque book ?': No" });
    for (let t = 0; t < 6 && !SAVED.test(await said()); t++) await app.sleep(0.5);
    if (!SAVED.test(await said())) await app.press('F10', { note: 'F10 / End: Save again (after the cheque book question)' });
    for (let t = 0; t < 30 && !SAVED.test(await said()) && !/create cheque book/i.test(await om.windowsText(app)); t++) await app.sleep(0.5);
  }
  await app.sleep(1);
  const out = await said();
  await app.note(`Save: ${out}`);
  return out;
}
export async function saveOk(app: App, what: string): Promise<void> {
  const said = await save(app);
  expect(said, `${what} is saved`).toMatch(SAVED);
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await os.home(app);
}

// ------------------------------------------------------------------------------------------------ list

export type ListRow = { rowIndex: string; date: string; voucherNo: string; party: string; amountText: string; amount: number };

/** Every drawn row of the open voucher list (cells by col-id). */
export async function listRows(app: App): Promise<ListRow[]> {
  bail(app);
  const raw = (await app.page.evaluate(() => {
    const out: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header') || !(r as HTMLElement).getClientRects().length) return;
      const k = r.getAttribute('row-index')!;
      out[k] = out[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => { out[k][c.getAttribute('col-id')!] = ((c as HTMLElement).innerText || '').trim(); });
    });
    return Object.entries(out).map(([k, v]) => ({ k, ...v }));
  })) as Record<string, string>[];
  return raw.filter((r) => (r.tmp_ledgername || r.voucherNo || '').trim()).map((r) => ({
    rowIndex: r.k, date: r.entryDate || '', voucherNo: r.voucherNo || '', party: r.tmp_ledgername || '',
    amountText: r.tmp_amount || '', amount: num(r.tmp_amount),
  }));
}

/** The list rows whose Party Name is `party` (exact), after searching the list for it. */
export async function rowsOf(app: App, party: string): Promise<ListRow[]> {
  const search = "input[placeholder^='Search here']:not(#controlRoomSearchField) >> visible=true";
  if (await app.page.locator(search).count()) {
    await app.fill(search, party, { note: `List search ${party}` });
    await app.sleep(3);
  }
  let rows = (await listRows(app)).filter((r) => r.party === party);
  for (let t = 0; t < 6 && !rows.length; t++) { await app.sleep(1); rows = (await listRows(app)).filter((r) => r.party === party); }
  await app.note(`List rows of ${party}: ${JSON.stringify(rows)}`);
  return rows;
}

/** The one list row of `party` in the list of `kind` (opened here); asserts it is there exactly once. */
export async function listRowOf(app: App, kind: Kind, party: string, shot?: string): Promise<ListRow> {
  await openList(app, kind);
  const rows = await rowsOf(app, party);
  if (shot) await app.screenshot(shot);
  expect(rows.length, `${LIST_TITLE[kind]}: one row of ${party}`).toBe(1);
  return rows[0];
}

/** Open the voucher of list row `party` (click its Party Name, Enter). */
export async function openFromList(app: App, kind: Kind, party: string): Promise<void> {
  await openList(app, kind);
  await rowsOf(app, party);
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]])[1]//div[@col-id="tmp_ledgername"]`, { note: `Voucher of ${party}` });
  await app.press('Enter', { note: 'Open the voucher (Enter)' });
  await app.sleep(4);
}

/** Delete the voucher of `party` from its list (open it, Del, Yes). Returns the toast text. */
export async function deleteVoucher(app: App, kind: Kind, party: string): Promise<string> {
  await openFromList(app, kind, party);
  const toasts = os.watchToasts(app);
  await app.press('Delete', { note: 'Del: Delete' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
  for (let t = 0; t < 20 && !/deleted/i.test(await toasts()); t++) await app.sleep(0.5);
  const said = await toasts();
  await app.note(`Delete: ${said}`);
  await app.sleep(2);
  await os.home(app);
  return said;
}

/** Clean-up: delete the voucher(s) of `party` that are still listed; never fails the case. */
export async function cleanupVouchers(app: App, kind: Kind, party: string): Promise<void> {
  cleaning = true;
  try { await cleanupLoop(app, kind, party); } finally { cleaning = false; }
}

async function cleanupLoop(app: App, kind: Kind, party: string): Promise<void> {
  for (let i = 0; i < 4; i++) {
    try {
      await openList(app, kind);
      if (!(await rowsOf(app, party)).length) return;
      await deleteVoucher(app, kind, party);
    } catch (e) {
      await app.note(`clean-up of ${party}: ${String(e).slice(0, 200)}`);
      await os.home(app).catch(() => undefined);
      return;
    }
  }
}

// ------------------------------------------------------------------------------------------------ whole vouchers

export type Line = { side: 'Dr' | 'Cr'; ledger: string; amount: number };

/** The list amount the code's convention gives for these lines: the credit-side total (amount + short amount). */
export const creditTotal = (lines: { side: string; amount?: number; cr?: number }[]): number =>
  sum(lines.map((l) => (/^Cr/i.test(l.side) ? (l.amount ?? l.cr ?? 0) : (l.cr ?? 0))));

/** A double-entry voucher of `kind` (journal / contra / debit or credit note) with `lines`, saved. Returns its No. */
/** Inst. No (cheque no) of line `row` (Contra/Journal grid col 'insno'). Live 29-Dec-2026 (login anuj): a Contra with a
 *  bank line was refused 'Please Fill Cheque No.' */
export async function chequeNo(app: App, row: number, no: string): Promise<void> {
  bail(app);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master' });
  await app.click(CELL(row, 'insno'), { note: `Inst. No of line ${row + 1}` });
  await app.sleep(0.8);
  if (!(await app.page.locator(`#txt-insno-${row}:visible`).count())) { await app.press('Enter', { optional: true }); await app.sleep(0.8); }
  await app.page.keyboard.type(no, { delay: 80 });
  await app.press('Tab', { note: `Inst. No ${no}` });
  await app.sleep(1);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master' });
}

export async function doubleEntry(app: App, kind: Kind, lines: Line[], narration = '', opts: { chequeRows?: number[] } = {}): Promise<string> {
  await newVoucher(app, kind);
  for (let i = 0; i < lines.length; i++) await line(app, i, lines[i].side, lines[i].ledger, lines[i].amount);
  for (const r of opts.chequeRows || []) await chequeNo(app, r, String(100000 + (Date.now() % 900000)).slice(0, 6));
  if (narration) await app.fill('[id^="txtRemark"] >> visible=true', narration, { optional: true, note: 'Narration' });
  const no = await voucherNo(app);
  const rows = await voucherRows(app);
  expect(rows.length, `${FORM_TITLE[kind]}: ${lines.length} lines entered`).toBe(lines.length);
  const foot = await footerTotals(app);
  expect(foot.dr, 'footer: Dr total = Cr total before saving').toBe(foot.cr);
  await saveOk(app, FORM_TITLE[kind]);
  return no;
}

/** The list row of `party` in the `kind` list shows exactly `expected` (2 decimals, as the voucher grid). */
export async function expectListAmount(app: App, kind: Kind, party: string, expected: number, shot?: string): Promise<ListRow> {
  const row = await listRowOf(app, kind, party, shot);
  await app.note(`${LIST_TITLE[kind]}: ${party} -> Amount '${row.amountText}' (expected ${expected.toFixed(2)})`);
  expect(row.amountText, `${LIST_TITLE[kind]}: the Amount of ${party}'s voucher is shown with 2 decimals`).toMatch(/^\d[\d,]*\.\d{2}$/);
  expect(row.amount, `${LIST_TITLE[kind]}: the Amount of ${party}'s voucher is the voucher total ${expected.toFixed(2)} (credit-side total)`).toBe(r2(expected));
  return row;
}

/** In the voucher opened from its list: F3 Modify (when the screen offers it), then line `row`'s Debit / Credit = amount. */
export async function modifyStart(app: App): Promise<void> {
  bail(app);
  if (await app.page.locator('role=button[name=/F3\\s*Modify/]').count()) await app.click('role=button[name=/F3\\s*Modify/]', { note: 'F3 Modify' });
  else await app.press('F3', { optional: true, note: 'F3 Modify' });
  await app.sleep(2);
}

/** Change the amount of an existing line (no Cr./Dr. / account change). */
export async function changeAmount(app: App, row: number, col: 'drAmount' | 'crAmount', amount: number): Promise<void> {
  bail(app);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master' });
  await app.click(CELL(row, col), { note: `${col === 'drAmount' ? 'Debit' : 'Credit'} of line ${row + 1}` });
  await app.sleep(1);
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) { await app.press('Enter', { optional: true }); await app.sleep(1); }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${col === 'drAmount' ? 'Debit' : 'Credit'} ${amount}` });
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list the Enter opened' });
}

/** Open a list the way a user does, from the side menu Accounting Trans. (the column captions are translated on this
 *  path; a direct URL load / page reload showed '₹ undefined', 'Tmp_ledgername' captions, live 28-Dec-2026). */
export async function openListViaMenu(app: App, kind: Kind): Promise<void> {
  bail(app);
  await os.home(app);
  if (kind !== 'contra') await app.openScreen(kind, { note: `Accounting Trans. > ${FORM_TITLE[kind]}` });
  else {
    // side menu path of tests/accounting/TC_ACC_040 (Contra has no lib/data/screens.json entry)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds the other groups)' });
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
    await app.sleep(2);
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Contra"]', { note: 'Accounting Trans. > Contra' });
  }
  await app.waitText(LIST_TITLE[kind]);
  await app.sleep(3);
}

/** Header captions of the open list grid by col-id ({} when the list shows its 'No ... Created Yet' page). */
export async function listHeaders(app: App): Promise<Record<string, string>> {
  bail(app);
  const h = (await app.page.evaluate(() => {
    const o: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((c) => {
      if (c.closest('ngb-modal-window') || !(c as HTMLElement).getClientRects().length) return;
      o[c.getAttribute('col-id')!] = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
    });
    return o;
  })) as Record<string, string>;
  await app.note(`List columns: ${JSON.stringify(h)}`);
  return h;
}

// ---------------------------------------------------------------------------------------------------------------
// GST inward entry = Journal with header 'GST Applicable' (live 28-Dec-2026, probe PROBE_JVL_7):
//   Dr GST expense ledger(s) (GST Applicable + HSN/SAC + Tax % Type) -> Cr registered party (QA_Supplier_Reg) with the
//   gross amount -> window 'GST Expenses Details' (Invoice No #txtInvoiceNo, Date, grid hsnname/gstdetail/taxableamount/
//   cgst/sgst/igst) -> F10 -> the screen adds 'CGST Input' / 'SGST Input' Dr lines -> 'Bill Adjustment' window of the
//   party (bill-by-bill) -> F10 -> 'Amount will be transfered into Advance. Want to proceed ?' Proceed -> F10 save.
// ---------------------------------------------------------------------------------------------------------------
/** Ledger Master > search (typed: the list filters on keys) > Edit `name`; false when it is not listed. */
async function openPartyEdit(app: App, name: string): Promise<boolean> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.click('input#SearchBox >> visible=true', { note: 'Ledger search' });
  await app.page.keyboard.type(name, { delay: 60 });
  const row = `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
  for (let t = 0; t < 16 && !(await app.page.locator(row).count()); t++) await app.sleep(0.5);
  if (!(await app.page.locator(row).count())) return false;
  await app.click(row, { note: `Ledger ${name}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
  return true;
}

const selText = (app: App, sel: string): Promise<string> => app.page.locator(sel).first().evaluate((e) => {
  const s = e as HTMLSelectElement | HTMLInputElement;
  return ((s.tagName === 'SELECT' ? (s as HTMLSelectElement).selectedOptions[0]?.text : s.value) || '').trim();
}).catch(() => '');

/** The GST inward supplier must be a REGISTERED dealer (GSTIN): login anuj's QA GST Billing General had
 *  QA_Supplier_Reg as 'Unregistered' with no GSTIN (29-Dec-2026), so no 'GST Expenses Details' window came.
 *  lib/qa_data.json wants it Registered, state 09: it is made so with the test GSTIN of lib/testData.gstin (the same
 *  PAN lib/testData.ensureSupplierGstin uses). That helper's untyped list search found no row there, hence this one. */
export async function ensureRegisteredSupplier(app: App, name = SUPPLIER): Promise<void> {
  bail(app);
  if (!(await openPartyEdit(app, name))) { await app.note(`TEST DATA: ${name} not found in the Ledger list`); await os.home(app); return; }
  const type = await selText(app, '#ddlLedgerType');
  const now = (await app.page.locator('#txtGSTNo').first().inputValue().catch(() => '')).trim();
  const leave = async () => { await app.press('Escape'); await app.sleep(1.5); await app.click('#btnYes', { optional: true, insideModal: true }); await app.sleep(1.5); await os.home(app); };
  if (now && !/unreg/i.test(type)) { await app.note(`TEST DATA: ${name} is ${type} with GSTIN ${now}`); await leave(); return; }
  const stateName = await selText(app, '#ddlStateLinkID');
  const codes: Record<string, string> = { 'uttar pradesh': '09', delhi: '07', haryana: '06', rajasthan: '08', maharashtra: '27', gujarat: '24', karnataka: '29' };
  const g = td.gstin(codes[stateName.toLowerCase()] || '09');
  await app.note(`TEST DATA: ${name} is '${type || '?'}' without a GSTIN: making it Registered with the test GSTIN ${g} (State ${stateName || '?'})`);
  const opt = await app.page.locator('#ddlLedgerType').first().evaluate((e) =>
    [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => /^(regular|registered)/i.test(t)) || '').catch(() => '');
  if (opt) await app.select('#ddlLedgerType', opt, { note: `Ledger Type = ${opt}` });
  await app.sleep(1.5);
  await app.click('#txtGSTNo', { note: 'GSTIN box' });
  await app.press('Control+a');
  await app.fill('#txtGSTNo', g, { note: `GSTIN ${g}` });
  await app.press('Tab', { target: '#txtGSTNo' });
  await app.sleep(1.5);
  await app.screenshot('test_data_supplier_registered');
  await app.press('F10', { note: 'F10 Update the party' });
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await os.home(app);
  expect(await openPartyEdit(app, name), `${name} is listed`).toBe(true);
  expect((await app.page.locator('#txtGSTNo').first().inputValue().catch(() => '')).trim(), `${name} GSTIN saved`).toBe(g);
  await leave();
}

export type GstItem = { ledger: string; taxable: number; rate: number };
let supplierChecked = false;

/** Expected GST of the items, as the GST window works it: per rate, CGST = SGST = taxable x rate/200 (2 decimals). */
export function gstOf(items: GstItem[]): { taxable: number; cgst: number; sgst: number; gst: number; gross: number } {
  const byRate = new Map<number, number>();
  for (const i of items) byRate.set(i.rate, r2((byRate.get(i.rate) || 0) + i.taxable));
  let cgst = 0;
  for (const [rate, tx] of byRate) cgst = r2(cgst + r2((tx * rate) / 200));
  const taxable = sum(items.map((i) => i.taxable));
  return { taxable, cgst, sgst: cgst, gst: r2(2 * cgst), gross: r2(taxable + 2 * cgst) };
}

export type GstWinRow = { hsn: string; gst: string; taxable: number; cgst: number; sgst: number; igst: number };

/** Rows of the open 'GST Expenses Details' window. */
export async function gstWindowRows(app: App): Promise<GstWinRow[]> {
  const rows = (await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((w) => /GST Expenses Details/.test((w as HTMLElement).innerText || '')).pop();
    if (!m) return [];
    const out: Record<string, Record<string, string>> = {};
    m.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index')!;
      out[k] = out[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => { const t = ((c as HTMLElement).innerText || '').trim(); if (t) out[k][c.getAttribute('col-id')!] = t; });
    });
    return Object.keys(out).sort((a, b) => +a - +b).map((k) => out[k]).filter((r) => r.taxableamount);
  })) as Record<string, string>[];
  const res = rows.map((r) => ({ hsn: r.hsnname || '', gst: r.gstdetail || '', taxable: num(r.taxableamount), cgst: num(r.cgst), sgst: num(r.sgst), igst: num(r.igst) }));
  await app.note(`GST Expenses Details rows: ${JSON.stringify(res)}`);
  return res;
}

/** The party's 'Bill Adjustment' window, when it opens: F10 and Proceed (the amount goes to Advance). */
export async function billAdjustment(app: App): Promise<void> {
  bail(app);
  for (let t = 0; t < 12 && !(await os.seen(app, 'Bill Adjustment')); t++) await app.sleep(0.5);
  if (!(await os.seen(app, 'Bill Adjustment'))) return;
  await app.press('F10', { note: 'Bill Adjustment: F10 Save (no bill picked)' });
  for (let t = 0; t < 12 && !(await os.seen(app, 'transfered into Advance')); t++) await app.sleep(0.5);
  await app.click('xpath=//ngb-modal-window[.//*[contains(normalize-space(.),"transfered into Advance")]]//button[normalize-space()="Proceed"]',
    { optional: true, insideModal: true, note: "Confirmation 'Amount will be transfered into Advance': Proceed" });
  await app.sleep(2);
}

export type GstEntry = { voucherNo: string; invoice: string; rows: VRow[]; foot: { dr: number; cr: number; drText: string; crText: string }; win: GstWinRow[] };

/** Enter (not save) a GST inward journal: items Dr, the party Cr with the gross, the GST window (Invoice No, F10),
 *  the bill adjustment. `extra` lines (other GST ledgers, e.g. a discount Cr) go between the items and the party. */
export async function gstInward(app: App, items: GstItem[], opts: { party?: string; partyAmount?: number; extra?: Line[] } = {}): Promise<GstEntry> {
  bail(app);
  const party = opts.party || SUPPLIER;
  const g = gstOf(items);
  const extra = opts.extra || [];
  const partyAmount = opts.partyAmount ?? g.gross;
  if (party === SUPPLIER && !supplierChecked) {
    // login anuj, 29-Dec-2026: no 'GST Expenses Details' window came (Bill Adjustment only): the supplier must be a
    // registered dealer (GSTIN) in the company the run uses; lib/testData gives it one when it has none.
    await ensureRegisteredSupplier(app, SUPPLIER);
    supplierChecked = true;
  }
  await newVoucher(app, 'journal');
  await setGstMode(app, true);
  let row = 0;
  for (const i of items) await line(app, row++, 'Dr', i.ledger, i.taxable);
  for (const l of extra) await line(app, row++, l.side, l.ledger, l.amount);
  await line(app, row++, 'Cr', party, partyAmount);
  for (let t = 0; t < 20 && !(await os.seen(app, 'GST Expenses Details')); t++) await app.sleep(0.5);
  await app.screenshot('gst_expenses_details');
  expect(await os.seen(app, 'GST Expenses Details'), "the 'GST Expenses Details' window opens after the registered party's amount").toBe(true);
  const win = await gstWindowRows(app);
  const invoice = `JVL${String(Date.now()).slice(-7)}`;
  await app.fill('ngb-modal-window #txtInvoiceNo', invoice, { note: `GST window: Invoice No ${invoice}` });
  await app.sleep(1);
  await app.press('F10', { note: 'GST window: F10 Save' });
  await app.sleep(3);
  const alert = (await om.windowsText(app)).replace(/\s+/g, ' ');
  if (/Duplicate Invoice|valid|not match/i.test(alert) && !/Bill Adjustment/.test(alert)) await app.note(`GST window said: ${alert.slice(0, 300)}`);
  await billAdjustment(app);
  const rows = await voucherRows(app);
  const foot = await footerTotals(app);
  const vno = await voucherNo(app);
  return { voucherNo: vno, invoice, rows, foot, win };
}

/** Save the open voucher; a 'Bill Adjustment' window that comes first is passed (F10, Proceed). */
export async function saveGst(app: App, what: string): Promise<void> {
  await billAdjustment(app);
  const said = await save(app);
  if (!SAVED.test(said) && /Bill Adjustment|transfered into Advance/.test(said)) {
    await app.click('xpath=//ngb-modal-window[.//*[contains(normalize-space(.),"transfered into Advance")]]//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
    await billAdjustment(app);
    const again = await save(app);
    expect(again, `${what} is saved`).toMatch(SAVED);
  } else expect(said, `${what} is saved`).toMatch(SAVED);
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await os.home(app);
}

/** Check the entered GST voucher: GST window per item rate, tax lines CGST/SGST Input, balanced footer; returns the
 *  credit-side total the list must show. */
export async function expectGstVoucher(app: App, items: GstItem[], e: GstEntry, extraCredit = 0): Promise<number> {
  const g = gstOf(items);
  expect(sum(e.win.map((w) => w.taxable)), 'GST window: total taxable = the items entered').toBe(g.taxable);
  expect(sum(e.win.map((w) => w.cgst)), `GST window: CGST = ${g.cgst}`).toBe(g.cgst);
  expect(sum(e.win.map((w) => w.sgst)), `GST window: SGST = ${g.sgst}`).toBe(g.sgst);
  const cg = sum(e.rows.filter((r) => /CGST/i.test(r.ledger)).map((r) => r.dr));
  const sg = sum(e.rows.filter((r) => /SGST/i.test(r.ledger)).map((r) => r.dr));
  expect(cg, `voucher: CGST Input line(s) Dr ${g.cgst}`).toBe(g.cgst);
  expect(sg, `voucher: SGST Input line(s) Dr ${g.sgst}`).toBe(g.sgst);
  const credit = sum(e.rows.map((r) => r.cr));
  expect(sum(e.rows.map((r) => r.dr)), 'voucher lines: Dr total = Cr total').toBe(credit);
  expect(Math.abs(credit - r2(g.gross + extraCredit)), `voucher: credit total ${credit} = taxable ${g.taxable} + GST ${g.gst}${extraCredit ? ` + ${extraCredit}` : ''} (round-off under 0.50)`).toBeLessThan(0.5);
  // Not asserted here (not the list's job): live 28-Dec-2026 the entry screen's footer kept the Cr total typed before the
  // auto round-off (Dr 2,341.00 / Cr 2,340.97 while the lines were 2,341.00 / 2,341.00). Recorded as an observation;
  // list vs voucher details is checked on the saved voucher (TC_JVL_009, TC_VLA_003/012).
  if (e.foot.cr !== credit || e.foot.dr !== sum(e.rows.map((r) => r.dr)))
    await app.note(`OBSERVATION: entry-screen footer Dr ${e.foot.drText} / Cr ${e.foot.crText} differs from the lines (Dr ${sum(e.rows.map((r) => r.dr))} / Cr ${credit})`);
  return credit;
}
