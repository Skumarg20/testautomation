// TC_CACC_204: Day Book total for a day equals the sum of the voucher books and bill registers of that day   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself, all today (day D = today, "today is easiest"), each on a NEW ledger so its Day Book
// line is found by the ledger name:
//   sale bill    QA_Party_CACC_204_<time> (new debtor)    1,000 (QA_Item_Exempt 20 x 50, 0% GST)   Day Book: party Dr 1,000
//   purchase     QA_Supplier_CACC_204_<time> (new)          500 (QA_Item_Exempt 10 x 50)            Day Book: supplier Cr 500
//   receipt      from the party, Agst the sale bill          400                                      Day Book: party Cr 400
//   payment      to the supplier, Agst the purchase bill     300                                      Day Book: supplier Dr 300
//   journal      Dr QA_Exp_CACC_204_<time> / Cr Cash Account 200                                     Day Book: expense Dr 200
// Data notes: company QA GST Billing General (os.COMPANY). The sheet's QA_Party_Debtor / QA_Supplier_Reg / QA_Item_GST12
// are replaced by new ledgers and the 0% item so the amounts are known exactly. Day Book route /report/daybook/db-default
// with col-ids Date, Ledger, VoucherNo, VoucherType, Debit, Credit (backend/knowledge/e2e_specs/accounting-reports.md,
// seen live 08-Oct-2026). Sale bill, receipt: lib/outstandingSteps.ts; purchase, payment: lib/outstandingMoreSteps.ts;
// journal: the steps of accounting/TC_CACC_215.
// QUESTION: the Books of Account entries (Sale, Purchase, Receipt, Payment, Journal) under Report > Accounts Report are
// not recorded: they are clicked by their text and their grids read by header; a date window, when one opens, is OK'd
// with its default (today is in it).
// Destructive: creates two parties, an expense ledger and five vouchers in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

const CASH = 'Cash Account';

// ---- journal (steps of accounting/TC_CACC_215)
async function createLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create ledger' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: `Group ${groupLabel}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Journal: line 1 Dr `exp` `amount`, line 2 Cr Cash Account; F10; print window closed. */
async function journal(app: App, exp: string, amount: number): Promise<void> {
  await os.home(app);
  await app.openScreen('journal');
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  await app.press('F2', { note: 'Create' });
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list that opens by itself' });
  await app.click('input[id^="txtEntryDate"]');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await pickLedger(app, exp);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Dr of line 1' });
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', amount, { insideModal: true });
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2 (Cr)' });
  await pickLedger(app, CASH);
  await app.press('F10', { note: 'Save the journal' });
  await app.waitText('Format', { note: 'Saved: print window' });
  await app.click('role=button:Close', { insideModal: true, optional: true });
  await app.sleep(2);
  await os.home(app);
}
// ---- end journal

type DRow = { Date: string; Ledger: string; VoucherNo: string; VoucherType: string; Debit: number; Credit: number };

/** Day Book (/report/daybook/db-default, opens on today): every line (scrolled so all rows are drawn). */
async function dayBook(app: App): Promise<DRow[]> {
  await os.home(app);
  await app.goto('/report/daybook/db-default');
  await app.waitText('Day Book');
  await app.sleep(5);
  const raw = (await app.page.evaluate(async () => {
    const seen: Record<string, Record<string, string>> = {};
    const grab = () => document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const k = (r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : '') + r.getAttribute('row-index');
      seen[k] = seen[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => { const t = ((c as HTMLElement).innerText || '').trim(); if (t) seen[k][c.getAttribute('col-id')!] = t; });
    });
    const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
    grab();
    for (let y = 0; v && y <= v.scrollHeight; y += 300) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
    return Object.values(seen);
  })) as Record<string, string>[];
  const rows = raw.map((r) => ({ Date: r.Date || '', Ledger: r.Ledger || '', VoucherNo: r.VoucherNo || '', VoucherType: r.VoucherType || '',
    Debit: os.num(r.Debit), Credit: os.num(r.Credit) }));
  await app.note(`Day Book: ${rows.length} lines`);
  await app.screenshot('TC_CACC_204_daybook');
  return rows;
}

/** Report > (Combined Report) > Accounts Report > Books of Account > `book`: its grid (QUESTION: entries not recorded). */
async function openBook(app: App, book: string): Promise<rs.Grid> {
  await os.home(app);
  await app.openScreen('report');
  await app.clickText('Accounts Report', { note: 'Accounts Report tab' });
  await app.sleep(1.5);
  await app.clickText('Books of Account', { optional: true, note: 'Books of Account group' });
  await app.sleep(1.5);
  // the side menu has its own 'Sale' / 'Purchase' links: the report entry is the one outside the side menu
  await app.click(`xpath=(//*[normalize-space(text())="${book}"][not(ancestor::*[starts-with(@id,"menu") or contains(@class,"sidebar") or contains(@class,"lft")])])[last()]`, { note: `Books of Account > ${book}` });
  await app.sleep(4);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btn-Ok" or @id="btn-OK"]',
    { optional: true, insideModal: true, timeoutMs: 4000, note: 'Date window: OK with its default (today is in it)' });
  await app.sleep(4);
  const g = await rs.readGrid(app);
  await app.screenshot(`TC_CACC_204_${book.replace(/\W+/g, '_')}`);
  await app.note(`${book} book: ${g.rows.length} rows, columns ${JSON.stringify(g.heads)}`);
  return g;
}

const norm = (d: string) => d.replace(/\//g, '-').trim();

test('Day Book total for a day equals the sum of the voucher books and bill registers of that day',
  { tag: ['@TC_CACC_204', '@p2', '@reports', '@daybook'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_204', createsData: true });
  const party = os.freshName('QA_Party_CACC_204');
  const supplier = os.freshName('QA_Supplier_CACC_204');
  const exp = os.freshName('QA_Exp_CACC_204');
  const inv = os.freshName('QA204').replace('_', '');
  // the five vouchers: the Day Book line that identifies each (ledger, side, amount)
  const V = [
    { name: 'sale bill', book: 'Sale', ledger: party, side: 'Debit' as const, amount: 1000, no: '' },
    { name: 'purchase bill', book: 'Purchase', ledger: supplier, side: 'Credit' as const, amount: 500, no: '' },
    { name: 'receipt', book: 'Receipt', ledger: party, side: 'Credit' as const, amount: 400, no: '' },
    { name: 'payment', book: 'Payment', ledger: supplier, side: 'Debit' as const, amount: 300, no: '' },
    { name: 'journal', book: 'Journal', ledger: exp, side: 'Debit' as const, amount: 200, no: '' },
  ];

  await test.step('Precondition: on day D (today) one sale bill, one purchase bill, one receipt, one payment and one journal; note each voucher number and amount', async () => {
    await app.useCompany(os.COMPANY);
    const bill = await os.saleBill(app, party, 1000, { create: true });
    await om.purchaseBill(app, supplier, inv, 500);
    await os.receipt(app, party, 400, [bill]);
    await om.paymentAgainst(app, supplier, 300, inv);
    await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
    await journal(app, exp, 200);
    await app.note(`Sale bill ${bill}, purchase invoice ${inv}`);
  });

  let day: DRow[] = [];
  await test.step("1-2. Open Report > Combined Report > Accounts Report tab > Day Book; it opens on today's date (heading 'Day Book'). Set the date to D if it is not today", async () => {
    day = await dayBook(app);   // D is today: the default date of the Day Book
  });

  await test.step('3. Note every voucher listed with its type, number and amount; count them', async () => {
    for (const v of V) {
      const hits = day.filter((r) => r.Ledger === v.ledger && r[v.side] === v.amount);
      expect(hits.length, `the ${v.name} (${v.ledger} ${v.side} ${v.amount}) appears exactly once in Day Book`).toBe(1);
      v.no = hits[0].VoucherNo;
      expect(v.no, `the ${v.name} has a voucher number in Day Book`).toBeTruthy();
    }
    const dated = day.filter((r) => /^\d{2}[-/]\d{2}[-/]\d{4}$/.test(r.Date.trim()));
    expect(dated.filter((r) => norm(r.Date) !== os.todayDash()).map((r) => `${r.Date} ${r.VoucherNo}`), 'no voucher of another day appears').toEqual([]);
    const keys = day.filter((r) => r.VoucherNo && (r.Debit || r.Credit)).map((r) => `${r.VoucherType}|${r.VoucherNo}|${r.Ledger}|${r.Debit}|${r.Credit}`);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i), 'no voucher is listed twice').toEqual([]);
    await app.note(`Day Book vouchers of the test: ${JSON.stringify(V.map((v) => [v.name, v.no, v.amount]))}`);
  });

  await test.step('4. Press Esc.', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(2);
  });

  // 5-7: each voucher once in its own book; 8: its number and amount there = Day Book
  const bookRow: Record<string, string[]> = {};
  const inBook = async (v: (typeof V)[number]) => {
    const g = await openBook(app, v.book);
    const hits = g.rows.filter((r) => Object.values(r).some((x) => x.includes(v.ledger)));
    expect(hits.length, `the ${v.name} (${v.ledger}) appears once in the ${v.book} book`).toBe(1);
    bookRow[v.name] = Object.values(hits[0]);
  };

  await test.step('5. Open Report > Combined Report > Books of Account > Sale for D and find the sale bill.', async () => {
    await inBook(V[0]);
  });

  await test.step('6. Open the Purchase book for D and find the purchase bill.', async () => {
    await inBook(V[1]);
  });

  await test.step('7. Open Books of Account > Receipt, Payment and Journal for D and find each voucher.', async () => {
    await inBook(V[2]);
    await inBook(V[3]);
    await inBook(V[4]);
  });

  await test.step("8. Compare each voucher's amount in Day Book with its own book.", async () => {
    for (const v of V) {
      const cells = bookRow[v.name] || [];
      expect(cells.some((x) => os.num(x) === v.amount), `${v.book} book: the ${v.name} amount is ${v.amount}, as in Day Book`).toBe(true);
      expect(cells.some((x) => x.split(/\s+/).includes(v.no)), `${v.book} book: voucher number ${v.no} is the same as in Day Book`).toBe(true);
    }
  });

  await os.home(app);
});
