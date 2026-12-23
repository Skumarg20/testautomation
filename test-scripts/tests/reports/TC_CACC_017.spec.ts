// TC_CACC_017: Credit Note Book shows a credit note voucher; Enter opens it for modify / delete / print   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: careportal:296781, careportal:298303.
// Test data the script makes itself: a NEW On Account debtor (QA_Party_CACC_017_<time>, in place of the sheet's shared
// QA_Party_Debtor) and a NEW Indirect Expenses ledger (QA_Exp_CACC_017_<time>); one credit note voucher Cr party 500 /
// Dr expense 500 dated today (On Account: no Bill Adjustment window).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General, any trade works). Voucher view
// buttons 'F3 Modify' / 'Del Delete' as seen on the receipt and contra vouchers (lib/outstandingSteps, TC_ACC_003).
// TODO live: the Credit Note voucher lines (as rs.creditNoteAgst), the Combined Report section 'Books of Account', the Date
// window, Enter on the book row, the Print button of the voucher view and the Back button.
// Destructive: creates two ledgers and one credit note in the QA company (kept: the voucher is the book's own row).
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

/** One saved Credit Note: line 1 Cr `party` `amount`, line 2 Dr `drLedger` (the app fills the Debit). Returns the
 *  Voucher No. read in the header before the save ('' when not found). */
async function creditNote(app: App, party: string, drLedger: string, amount: number): Promise<{ vno: string; said: string }> {
  await newVoucher(app, 'credit_note');
  await app.click(ROW_CELL(0, 'ledgerLinkID'), { note: 'Line 1: Account' });
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, 0, party);
  await digits(app, '#txt-crAmount-0', amount);
  await app.press('Enter', { target: '#txt-crAmount-0', note: `Cr ${amount}` });
  await app.sleep(2);
  await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2' });
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, 1, drLedger);
  await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]`, { note: `Line 2 Debit ${amount}` });
  const vno = await headerVoucherNo(app);
  const said = await saveEnd(app);
  return { vno, said };
}
// ---------------------------------------------------------------- end of local helpers

test('Credit Note Book shows a credit note voucher; Enter opens it for modify / delete / print',
  { tag: ['@TC_CACC_017', '@p2', '@reports', '@books-of-account'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_017', createsData: true });
  const party = os.freshName('QA_Party_CACC_017');
  const exp = os.freshName('QA_Exp_CACC_017');
  const AMOUNT = 500;
  let vno = '';
  const ownRow = async () => (await readAll(app)).rows.find((r) => r._text.includes(party) && inDrCr(r, AMOUNT));

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
    await rs.newLedger(app, party, { onAccount: true });
    await ledgerMaster(app, exp, 'Indirect Exp', 'Indirect Expenses');
    const cn = await creditNote(app, party, exp, AMOUNT);
    expect(cn.said, 'the credit note is saved').toMatch(/Saved Successfully/i);
    vno = cn.vno;
  });

  await test.step("2. Click Report in the left menu: the 'Combined Report' window opens", async () => {
    await combinedReport(app);
  });

  await test.step("3-4. Go to the 'Books of Account' section / tab; click 'Credit Note': the Credit Note Book opens", async () => {
    await reportEntry(app, 'Credit Note', 'Books of Account');
    await app.waitText('Books of Account');
    expect(await pageText(app), "title 'Books of Account : Credit Note'").toMatch(/Books of Account\s*:\s*Credit Note/i);
  });

  await test.step('5. Set the date (Alt+D) to cover the voucher', async () => {
    await rs.reportDates(app, os.todayDash(), os.todayDash());
    const r = await ownRow();
    await app.screenshot('TC_CACC_017_book');
    expect(r, `the own credit note (${party}, ${AMOUNT}) is listed`).toBeTruthy();
    expect(cell(r, /^date$/i), 'with its date (today)').toBe(os.todayDash());
    const listed = cell(r, /voucher\s*no/i);
    expect(listed, 'with its voucher no.').toBeTruthy();
    if (vno) expect(listed, 'the voucher no. noted when it was saved').toBe(vno);
    vno = listed;
  });

  await test.step('6. Press Enter on the own credit note row', async () => {
    await app.click(`xpath=(//div[@role="row"][.//div[@col-id][contains(normalize-space(.),"${party}")]])[1]//div[@col-id][contains(normalize-space(.),"${party}")]`, { note: 'Own credit note row' });
    await app.press('Enter', { note: 'Enter on the row' });
    await app.sleep(4);
    await app.waitText('Credit Note Voucher', { note: 'the Credit Note Voucher entry opens' });
    await app.assertText(party);
  });

  await test.step('7. Look at the buttons of the voucher entry', async () => {
    await app.screenshot('TC_CACC_017_voucher');
    await app.assertVisible('xpath=//button[contains(normalize-space(.),"Modify")]', { note: 'Modify option' });
    await app.assertVisible('xpath=//button[contains(normalize-space(.),"Delete")]', { note: 'Delete option' });
    await app.assertVisible('xpath=//*[(self::button or self::a) and (contains(normalize-space(.),"Print") or @title="Print")]', { note: 'Print option' });
  });

  await test.step('8. Click Back', async () => {
    await app.click('xpath=//*[(self::button or self::a) and (normalize-space(.)="Back" or contains(normalize-space(.),"Back") or @title="Back")][not(ancestor::ngb-modal-window)]', { note: 'Back' });
    await app.sleep(4);
    await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Are you sure', note: 'Leave the voucher unchanged: Yes' });
    await app.waitText('Books of Account', { note: 'back in the Credit Note Book' });
    const r = await ownRow();
    expect(r, 'the row is still listed').toBeTruthy();
    expect(cell(r, /voucher\s*no/i), 'same voucher no.').toBe(vno);
    expect(inDrCr(r, AMOUNT), `still ${AMOUNT}: nothing is changed`).toBe(true);
  });

  await os.home(app);
});
