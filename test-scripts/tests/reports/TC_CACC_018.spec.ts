// TC_CACC_018: Journal Book lists journal vouchers with both Dr and Cr ledgers   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:296783, jira:MBC-17875 (Narration column in the detail view).
// Test data the script makes itself: a NEW Indirect Expenses ledger (QA_Exp_CACC_018_<time>), a NEW On Account debtor
// (QA_Party_CACC_018_<time>, in place of the shared QA_Party_Debtor; On Account so no Bill Adjustment window opens) and one
// journal dated today: Dr expense 250 / Cr party 250, narration 'QA journal CACC_018 <time>'.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General, any trade works). Journal steps of
// accounting/TC_ACC_040. QUESTION: the Journal Book column names are not documented (sheet: UNVERIFIED); columns are found
// by their captions (Date / Voucher No / Particular / Debit / Credit / Narration).
// TODO live: the Combined Report section 'Books of Account' > 'Journal', the Date window, the detail view switch.
// Destructive: creates two ledgers and one journal in the QA company (kept: the voucher is the book's own row).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

// ---------------------------------------------------------------- local helpers
/** Report (left menu): the 'Combined Report' window, tabs Accounts Report / Inventory Report / Statutory Report (as the
 *  passing gst/TC_CACC_060: openScreen('report'), then the tab and the entry by their text). */
async function combinedReport(app: App, tab?: string): Promise<void> {
  await os.home(app);
  await app.openScreen('report', { note: "Report in the left menu: the 'Combined Report' window" });
  await app.waitText('Accounts Report');
  await app.sleep(2);
  if (tab) {
    await app.clickText(tab, { note: `Tab '${tab}'` });
    await app.sleep(2);
  }
}

/** Click the entry `name` of the open Combined Report; with `section`, the first one after that heading (the same
 *  words are also in the side menu). TODO live: the section headings are taken from the sheet / careportal. */
async function reportEntry(app: App, name: string, section?: string): Promise<void> {
  const own = `not(ancestor::nav) and not(ancestor::*[contains(@class,"sidebar") or contains(@class,"side-menu")])`;
  const xp = section
    ? `xpath=//*[normalize-space(text())="${section}"]/following::*[normalize-space(text())="${name}"][${own}]`
    : `xpath=//*[normalize-space(text())="${name}"][${own}]`;
  await app.click(xp, { note: section ? `${section} > ${name}` : name });
  await app.sleep(4);
}

/** The text of the page outside the windows (titles, captions), spaces collapsed. */
async function pageText(app: App): Promise<string> {
  return ((await app.page.evaluate(() => {
    const c = document.body.cloneNode(true) as HTMLElement;
    c.querySelectorAll('ngb-modal-window, nav, .sidebar').forEach((e) => e.remove());
    return c.innerText || c.textContent || '';
  }).catch(() => '')) as string).replace(/\s+/g, ' ');
}
type Row = Record<string, string>;

/**
 * Every row of the report grid (on the page, or in the top window), scrolled down and to the right so every row and
 * column is drawn (the grids draw only what is in view). Each row is keyed by its header text (as shown), by
 * 'col:<col-id>', and '_text' holds the whole row. Rows of a second grid (e.g. the Grand Total grid) come after.
 */
async function readAll(app: App, where: 'page' | 'modal' = 'page'): Promise<{ heads: string[]; rows: Row[] }> {
  const out = (await app.page.evaluate(async (inModal) => {
    const root: ParentNode = inModal
      ? ([...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop() || document)
      : document;
    const mine = (e: Element) => inModal || !e.closest('ngb-modal-window');
    const roots = [...root.querySelectorAll('.ag-root')];
    const heads: Record<string, string> = {};
    const rows: Record<string, Record<string, string>> = {};
    const grab = () => {
      root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        if (!mine(h)) return;
        const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t) heads[h.getAttribute('col-id')!] = t;
      });
      root.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (!mine(r) || r.closest('.ag-header')) return;
        const k = `${roots.indexOf(r.closest('.ag-root') as Element)}:${r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : ''}${r.getAttribute('row-index')}`;
        rows[k] = rows[k] || {};
        r.querySelectorAll('[col-id]').forEach((c) => {
          const t = ((c as HTMLElement).innerText || '').trim();
          if (t) rows[k][c.getAttribute('col-id')!] = t;
        });
      });
    };
    grab();
    const vs = ([...root.querySelectorAll('.ag-body-viewport')] as HTMLElement[]).filter(mine);
    const hs = ([...root.querySelectorAll('.ag-center-cols-viewport, .ag-header-viewport, .ag-body-horizontal-scroll-viewport')] as HTMLElement[]).filter(mine);
    for (const v of vs.slice(0, 2)) {
      for (let y = 0; y <= v.scrollHeight + 300; y += 300) {
        v.scrollTop = y;
        const wide = Math.max(v.scrollWidth, ...hs.map((h) => h.scrollWidth));
        for (let x = 0; x <= wide + 500; x += 500) {
          v.scrollLeft = x;
          hs.forEach((h) => { h.scrollLeft = x; });
          await new Promise((r) => setTimeout(r, 200));
          grab();
        }
        v.scrollLeft = 0;
        hs.forEach((h) => { h.scrollLeft = 0; });
      }
      v.scrollTop = 0;
    }
    const order = (k: string) => { const [a, b] = k.split(':'); return Number(a) * 1e6 + (b.startsWith('f') ? 5e5 : 0) + Number(b.replace('f', '')); };
    return { heads, rows: Object.keys(rows).sort((a, b) => order(a) - order(b)).map((k) => rows[k]) };
  }, where === 'modal')) as { heads: Record<string, string>; rows: Record<string, string>[] };
  const rows = out.rows.filter((r) => Object.keys(r).length).map((r) => {
    const o: Row = { _text: Object.values(r).join(' | ') };
    for (const [id, v] of Object.entries(r)) {
      o[`col:${id}`] = v;
      if (out.heads[id]) o[out.heads[id]] = v;
    }
    return o;
  });
  return { heads: Object.values(out.heads), rows };
}

/** The value of the first column whose header matches `head` ('' when the row has none). */
const cell = (r: Row | undefined, head: RegExp): string => {
  if (!r) return '';
  const k = Object.keys(r).find((h) => !h.startsWith('col:') && h !== '_text' && head.test(h));
  return k ? r[k] : '';
};

/** '1,500.00 Cr' -> -1500, '1,500.00 Dr' / '1500' -> 1500, '' -> 0 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);

/** Is a column with this caption shown ('₹ Debit' counts as Debit, 'Voucher No.' as Voucher No)? */
const normHead = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const hasColumn = (heads: string[], name: string) => heads.some((h) => normHead(h) === normHead(name));

/** Does the text show the amount `n` (any thousands separators, 2 decimals or none)? */
const hasAmount = (text: string, n: number) => (text.replace(/,/g, '').match(/\d+(\.\d+)?/g) || []).some((x) => Math.abs(parseFloat(x) - Math.abs(n)) < 0.005);

/** Is `n` the row's Debit or Credit amount? */
const inDrCr = (r: Row | undefined, n: number) => [/debit/i, /credit/i].some((h) => Math.abs(os.num(cell(r, h)) - n) < 0.005);
// Voucher steps copied from accounting/TC_ACC_003, TC_ACC_040 and TC_ACC_046 (written 16-Dec-2026 on the live-seen
// Receipt / Contra / Ledger steps of lib/outstandingSteps.ts and DATA_ACC_contra_ledgers).
const ROW_CELL = (row: number, col: string) => `xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`;
type Kind = 'journal' | 'payment' | 'receipt' | 'credit_note';
const TITLE: Record<Kind, string> = { journal: 'Journal', payment: 'Payment', receipt: 'Receipt', credit_note: 'Credit Note' };

/** Master > Ledger (Alt+L) > Create/F2: a NEW ledger in `group` (typed `typed` in the group box), saved. */
async function ledgerMaster(app: App, name: string, typed: string, group: string): Promise<void> {
  const page = app.page;
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', typed);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${group}"]`, { note: `Account Group ${group}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', group);
  if (await page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile' });
  if (group === 'Bank Accounts') {
    // 'Account No' in Bank Detail is mandatory for a bank ledger (seen live 11-Dec-2026)
    const acc = (await page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No' });
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** In the open Ledger Master window: search `name` and take it for grid row `row`. */
async function pickLedger(app: App, row: number, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible(`${ROW_CELL(row, 'ledgerLinkID')}[normalize-space(.)="${name}"]`, { note: `Row ${row + 1} account is ${name}` });
}

/** Type an amount key by key into a voucher grid box (the grid keeps only typed keys, as os.typeDigits does). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) {
    await app.press(ch, { target: sel, note: `Amount ${amount}` });
    await app.page.waitForTimeout(250);
  }
}

/** Accounting Trans. > Journal / Payment / Receipt / Credit Note: the '<X> Voucher List', then Create/F2. */
async function newVoucher(app: App, kind: Kind): Promise<void> {
  await os.home(app);
  await app.openScreen(kind, { note: `Accounting Trans. > ${TITLE[kind]}` });
  await app.waitText(`${TITLE[kind]} Voucher List`);
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText(`${TITLE[kind]} Voucher`);
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Save"]', { optional: true, insideModal: true, ifText: 'Preference', note: 'Preferences window: Save' });
}

/** The Voucher No. in the header of the open voucher ('' when its box is not found). */
// QUESTION: the header box id of the voucher 'Voucher No.' is not recorded; [id^="txtVoucherNo"] is from TC_CACC_214.
async function headerVoucherNo(app: App): Promise<string> {
  for (const sel of ['[id^="txtVoucherNo"]', '[formcontrolname="voucherNo"]', '[formcontrolname="entryNo"]']) {
    const box = app.page.locator(`${sel} >> visible=true`).first();
    if (!(await box.count())) continue;
    const v = ((await box.inputValue().catch(() => '')) || (await box.innerText().catch(() => ''))).trim();
    if (v) {
      await app.note(`Voucher No. in the header: ${v}`);
      return v;
    }
  }
  await app.note('Voucher No. box not found in the header');
  return '';
}

/** End (Save) of the open voucher; a save window is answered Save; waits for 'Successfully'. Returns the toasts. */
async function saveEnd(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('End', { note: 'End (Save)' });
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Save"]', { optional: true, insideModal: true, unlessText: 'Successfully', note: 'Save window: Save' });
  await app.waitText('Successfully');
  await app.sleep(1);
  const said = await toasts();
  await app.note(`Save: ${said}`);
  await os.home(app);
  return said;
}
/** Cr./Dr. of a Journal row: leave it when it already shows `side`, else choose it (accounting/TC_ACC_040). */
async function setSide(app: App, row: number, side: 'Cr' | 'Dr'): Promise<void> {
  const now = ((await app.page.locator(ROW_CELL(row, 'creditOrDebit')).innerText().catch(() => '')) || '').trim();
  if (new RegExp(`^${side}`, 'i').test(now)) return;
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list to set Cr./Dr.' });
  await app.click(ROW_CELL(row, 'creditOrDebit'), { note: `Cr./Dr. of row ${row + 1}` });
  await app.press(side[0], { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  expect(((await app.page.locator(ROW_CELL(row, 'creditOrDebit')).innerText().catch(() => '')) || '').trim(), `row ${row + 1} Cr./Dr. = ${side}`).toMatch(new RegExp(`^${side}`, 'i'));
}

/** Click the Account cell of `row` (the ledger window opens) and take `name`. */
async function accountRow(app: App, row: number, name: string): Promise<void> {
  if (!(await os.seen(app, 'Ledger Master'))) {
    await app.click(ROW_CELL(row, 'ledgerLinkID'), { note: `Account cell of row ${row + 1}` });
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger window' });
  }
  await pickLedger(app, row, name);
}

/** Type `amount` in the `col` cell (crAmount / drAmount) of `row` and press Enter. */
async function amountCell(app: App, row: number, col: 'crAmount' | 'drAmount', amount: number): Promise<void> {
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(ROW_CELL(row, col), { note: `${col === 'crAmount' ? 'Credit' : 'Debit'} of row ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${col === 'crAmount' ? 'Credit' : 'Debit'} ${amount}` });
  await app.sleep(1.5);
}

/** One saved Journal: row 1 Cr `cr`, row 2 Dr `dr`, both `amount`, narration. Returns the header Voucher No. and toasts. */
async function journal(app: App, cr: string, dr: string, amount: number, narration: string): Promise<{ vno: string; said: string }> {
  await newVoucher(app, 'journal');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]', note: 'Date: today, Enter' });
  await app.sleep(1.5);
  await setSide(app, 0, 'Cr');
  await accountRow(app, 0, cr);
  await amountCell(app, 0, 'crAmount', amount);
  await setSide(app, 1, 'Dr');
  await accountRow(app, 1, dr);
  await amountCell(app, 1, 'drAmount', amount);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list of the next row' });
  await app.fill('textarea#remark', narration, { note: 'Narration' });
  const vno = await headerVoucherNo(app);
  const said = await saveEnd(app);
  return { vno, said };
}
// ---------------------------------------------------------------- end of local helpers

test('Journal Book lists journal vouchers with both Dr and Cr ledgers',
  { tag: ['@TC_CACC_018', '@p3', '@reports', '@books-of-account'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_018', createsData: true });
  const exp = os.freshName('QA_Exp_CACC_018');
  const party = os.freshName('QA_Party_CACC_018');
  const AMOUNT = 250;
  const narration = os.freshName('QA journal CACC_018');
  let vno = '';
  let mine: Row[] = [];

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    await ledgerMaster(app, exp, 'Indirect Exp', 'Indirect Expenses');
    await rs.newLedger(app, party, { onAccount: true });
    const j = await journal(app, party, exp, AMOUNT, narration);
    expect(j.said, 'the journal is saved').toMatch(/Saved Successfully/i);
    vno = j.vno;
  });

  await test.step("2. Click Report in the left menu: the 'Combined Report' window opens", async () => {
    await combinedReport(app);
  });

  await test.step("3-4. Go to the 'Books of Account' section / tab; click 'Journal': the Journal Book opens", async () => {
    await reportEntry(app, 'Journal', 'Books of Account');
    await app.waitText('Journal');
  });

  await test.step('5. Set the date (Alt+D) to cover the journal', async () => {
    await rs.reportDates(app, os.todayDash(), os.todayDash());
  });

  await test.step('6. Find the journal by its voucher no.', async () => {
    const g = await readAll(app);
    await app.screenshot('TC_CACC_018_book');
    await app.note(`Journal Book columns: ${JSON.stringify(g.heads)}`);
    // the voucher's lines: the rows naming one of its two ledgers
    mine = g.rows.filter((r) => r._text.includes(exp) || r._text.includes(party));
    await app.note(`Lines of the own journal: ${JSON.stringify(mine.map((r) => r._text))}`);
    expect(mine.length, 'the own journal is listed').toBeGreaterThan(0);
    const listed = mine.map((r) => cell(r, /voucher\s*no/i)).find((v) => v) || '';
    expect(listed, 'it is listed with its voucher no.').toBeTruthy();
    if (vno) expect(listed, 'the voucher no. noted when it was saved').toBe(vno);
    vno = listed;
    // both ledgers: 250 Debit and 250 Credit
    const dr = g.rows.find((r) => r._text.includes(exp));
    const cr = g.rows.find((r) => r._text.includes(party));
    expect(dr, `the Dr ledger ${exp} is shown`).toBeTruthy();
    expect(cr, `the Cr ledger ${party} is shown`).toBeTruthy();
    expect(os.num(cell(dr, /debit/i)), `${exp}: Debit ${AMOUNT}`).toBe(AMOUNT);
    expect(os.num(cell(cr, /credit/i)), `${party}: Credit ${AMOUNT}`).toBe(AMOUNT);
    const ownDr = mine.reduce((s, r) => s + os.num(cell(r, /debit/i)), 0);
    const ownCr = mine.reduce((s, r) => s + os.num(cell(r, /credit/i)), 0);
    expect(ownDr, 'Debit total of the journal = Credit total').toBe(ownCr);
    const total = g.rows.find((r) => /total/i.test(r._text));
    expect(total, 'the book shows a total row').toBeTruthy();
    expect(os.num(cell(total, /debit/i)), 'book Debit total = Credit total').toBe(os.num(cell(total, /credit/i)));
  });

  await test.step('7. Open the detail view and look at the Narration column', async () => {
    // TODO live: the detail view switch of the book ('Detail' button / F8 as other reports) is taken by its caption
    await app.click('xpath=//*[(self::button or self::a or self::span) and (contains(normalize-space(.),"Detail") or @title="Detail")][not(ancestor::ngb-modal-window)]', { note: 'Detail view' });
    await app.sleep(4);
    const g = await readAll(app);
    await app.screenshot('TC_CACC_018_detail');
    expect(hasColumn(g.heads, 'Narration'), 'the detail view has a Narration column').toBe(true);
    const row = g.rows.find((r) => r._text.includes(narration));
    expect(row, 'the own journal is in the detail view').toBeTruthy();
    expect(cell(row, /narration/i), 'the Narration column shows the narration').toContain(narration);
  });

  await os.home(app);
});
