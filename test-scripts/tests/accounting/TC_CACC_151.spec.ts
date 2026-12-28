// TC_CACC_151: Editing a credit note amount keeps it on the Credit side (MB-039718)
// Source: reviewer sheet D:\Merged_Test_Cases.xlsx (S.No 74, Teena: Status Pass) - its preconditions, steps and expected
// results are the test.steps below. KB: jira:MBC-18392.
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, edit, regression
// Company: QA GST Billing General (os.COMPANY; the sheet: "QA Billing General", trade:all).
// Test data the script makes itself (precondition 5 "as in TC_CACC_150"): a NEW Bill-By-Bill debtor QA_Party_C151_<time>
//   (Sundry Debtors, precondition 3; a fresh party per run so its ledger and outstanding hold only this run's entries -
//   QA_Party_Debtor's long report draws rows only when scrolled), a credit sale bill of 1,000 (20 x QA_Item_Exempt @ 50,
//   os.saleBill, live-passing FE_OS_054) and a Credit Note Cr party 400 / Dr Sales, Bill Adjustment Agst Ref the bill
//   (rs.creditNoteAgst, live-passing FE_OS_054). The Dr ledger is Sales (the credit note's ledger list does not offer an
//   Indirect Expenses ledger such as QA_Exp_Txn: 'QA_Exp_Txn Not Found!', live 25-Dec-2026).
// Live 25-Dec-2026 (probe, app 4.3.617.b): list row + Enter opens the voucher, 'F3 Modify'; Cr 700 + Enter opens Bill
//   Adjustment with the bill (Adjusted 400 Cr) and the focus in its Adjusted Amt.; 700 + Enter adjusts it and closes the
//   window; Dr line Amount #txt-drAmount-1 = 700; F10 -> 'Credit Note Voucher Updated Successfully !'. Report > Ledger of the
//   party (Ledger Master, double-click): Sale 0000xxx Debit 1000.00, Credit Note (A/C) CNxxxxx Credit 700.00, 300.00 Dr.
// Destructive: creates a party, a sale bill and a credit note in the QA company (left there, as FE_OS_054).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const CN_ROW = (party: string) => `(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]])[1]`;
type LRow = { Date: string; VoucherNo: string; VoucherType: string; Debit: number; Credit: number; Balance: string };

/** Accounting Trans. > Credit Note: the 'Credit Note Voucher List'. */
async function creditNoteList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('credit_note', { note: 'Accounting Trans. > Credit Note' });
  await app.waitText('Credit Note Voucher List');
  await app.sleep(3);
}

/** Text of a list cell `col` of the credit note row of `party` ('' when not listed). */
async function cnCell(app: App, party: string, col: string): Promise<string> {
  return ((await app.page.locator(`xpath=${CN_ROW(party)}//div[@col-id="${col}"]`).first().innerText({ timeout: 8000 }).catch(() => '')) || '').trim();
}

/** Type `value` key by key into a voucher grid box (the grid keeps typed keys only). */
async function digits(app: App, sel: string, value: number): Promise<void> {
  await app.press('Control+a', { target: sel });
  for (const ch of String(value)) await app.press(ch, { target: sel, note: `Amount ${value}` });
}

/** Report > Ledger of `party` (Ledger Master list, double-click): its rows (Total row apart) and the closing balance. */
async function ledgerReport(app: App, party: string): Promise<{ rows: LRow[]; closing: string }> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', party, { note: `Search ${party}` });
  await app.sleep(3);
  await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${party}"])[1]`, { note: `Ledger report of ${party}` });
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
  await app.sleep(5);
  const raw = (await app.page.evaluate(() => {
    const out: Record<string, string>[] = [];
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      const o: Record<string, string> = {};
      r.querySelectorAll('[col-id]').forEach((c) => { o[c.getAttribute('col-id')!] = ((c as HTMLElement).innerText || '').trim(); });
      if (Object.values(o).some((v) => v)) out.push(o);
    });
    return out;
  })) as Record<string, string>[];
  const all = raw.map((r) => ({ Date: r.Date || '', VoucherNo: r.VoucherNo || '', VoucherType: r.VoucherType || '',
    Debit: os.num(r.Debit), Credit: os.num(r.Credit), Balance: r.ClosingBalance || '' }));
  const total = all.find((r) => /^total$/i.test(r.Date));
  const rows = all.filter((r) => !/^total$/i.test(r.Date) && (r.VoucherNo || r.VoucherType));
  await app.note(`Ledger ${party}: ${JSON.stringify(rows)} total ${JSON.stringify(total ?? null)}`);
  return { rows, closing: total?.Balance || (rows.length ? rows[rows.length - 1].Balance : '') };
}

test('Editing A Credit Note Amount (MB-039718) → QA GST Billing General → Sale Bill 1,000 → Credit Note 400 Against It → Open It From The List → F3 Modify → Cr 700, Dr 700, Adjust 700 Against The Bill → Update → Party Ledger Shows 700 Cr And No Dr Entry → Bill Outstanding 300', { tag: ['@TC_CACC_151', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_151', createsData: true });
  const party = os.freshName('QA_Party_C151');
  let bill = '';
  let cn = '';
  let said = '';

  await test.step('Preconditions: Bill-By-Bill debtor (here a new QA_Party_C151_<run>); sale bill 1000 for it and a credit note of 400 against it (as in TC_CACC_150)', async () => {
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, 1000, { create: true });
    await rs.creditNoteAgst(app, party, 400, bill, 'Sales');
    await creditNoteList(app);
    cn = await cnCell(app, party, 'voucherNo');
    await app.note(`Sale bill ${bill}; credit note ${cn}`);
    expect(cn, 'the credit note of 400 is in the list').toMatch(/\S/);
    expect(os.num(await cnCell(app, party, 'tmp_amount')), 'the credit note is 400').toBe(400);
  });

  await test.step('1. Log in and open the company QA Billing General (here QA GST Billing General)', async () => {
    await app.assertText('Credit Note Voucher List');
  });

  await test.step('2. Open Accounting Trans. > Credit Note list, select the credit note, Enter', async () => {
    await creditNoteList(app);
    await app.click(`xpath=${CN_ROW(party)}//div[@col-id="tmp_ledgername"]`, { note: `Credit note ${cn} (${party})` });
    await app.sleep(1);
    await app.press('Enter', { note: 'Enter: open it' });
    await app.sleep(3);
    await app.assertValue('input[formcontrolname="voucherNo"]', cn, { note: `credit note ${cn} is open` });
  });

  await test.step('3. Click Modify', async () => {
    await app.click('role=button:F3 Modify', { note: 'F3 Modify' });
    await app.sleep(3);
    await app.assertVisible('xpath=//button[contains(normalize-space(.),"Update")]', { note: 'modify mode (F10 / End Update)' });
  });

  await test.step('4. Change the party Credit from 400 to 700 and the Dr line to 700; adjust 700 against the bill', async () => {
    await app.assertVisible(`xpath=(//div[@row-index="0"][not(ancestor::ngb-modal-window)][.//div[@col-id="ledgerLinkID"][normalize-space()="${party}"]]//div[@col-id="crAmount"][contains(normalize-space(.),"400.00")])[1]`, { note: 'line 1: the party Cr 400.00' });
    await app.click('xpath=(//div[@row-index="0"][not(ancestor::ngb-modal-window)]//div[@col-id="crAmount"])[1]', { note: 'Line 1 Credit' });
    await app.sleep(1);
    await digits(app, '#txt-crAmount-0', 700);
    await app.press('Enter', { target: '#txt-crAmount-0', note: 'Cr 700' });
    await app.waitText('Bill Adjustment');
    await app.sleep(1.5);
    const rows = await os.adjRows(app);
    await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)}`);
    expect(rows.find((r) => r.ref === bill)?.adjusted, `bill ${bill} carries the 400 adjusted so far`).toBe(400);
    await os.adjType(app, bill, 700);
    // live: Enter on the Adjusted Amt. closes the window by itself; when it is still open it is saved
    if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'No');
    await app.click('xpath=(//div[@row-index="1"][not(ancestor::ngb-modal-window)]//div[@col-id="drAmount"])[1]', { note: 'Line 2 (Dr Sales) Amount' });
    await app.sleep(1);
    await digits(app, '#txt-drAmount-1', 700);
    await app.press('Enter', { target: '#txt-drAmount-1', note: 'Dr 700' });
    await app.sleep(2);
    await app.assertVisible('xpath=(//div[@row-index="0"][not(ancestor::ngb-modal-window)]//div[@col-id="crAmount"][contains(normalize-space(.),"700.00")])[1]', { note: 'line 1 Cr 700.00' });
    await app.assertVisible('xpath=(//div[@row-index="1"][not(ancestor::ngb-modal-window)]//div[@col-id="drAmount"][contains(normalize-space(.),"700.00")])[1]', { note: 'line 2 Dr 700.00' });
  });

  await test.step('5. Click Update / F10 / End and read the message', async () => {
    const watch = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End Update' });
    for (let t = 0; t < 40 && !(await watch()); t++) await app.sleep(0.5);
    said = await watch();
    await app.note(`the app said: ${said}`);
    // Message 'Credit Note Voucher updated successfully'
    expect(said, "message 'Credit Note Voucher updated successfully'").toMatch(/Credit Note Voucher Updated Successfully/i);
    await app.click('role=button:Close', { insideModal: true, optional: true, note: 'Close the print window' });
    await app.sleep(2);
    await creditNoteList(app);
    expect(os.num(await cnCell(app, party, 'tmp_amount')), `credit note ${cn} is listed at 700`).toBe(700);
  });

  await test.step(`6. Open Report > Ledger for QA_Party_Debtor (here ${party})`, async () => {
    const { rows, closing } = await ledgerReport(app, party);
    await app.screenshot('TC_CACC_151_ledger');
    const mine = rows.filter((r) => r.VoucherNo === cn);
    // The ledger shows the credit note as 700 Cr; no Dr entry is created for it
    expect(mine.length, `one ledger row for credit note ${cn}`).toBe(1);
    expect(mine[0]?.Credit, `credit note ${cn} is 700 Cr`).toBe(700);
    expect(mine.some((r) => r.Debit > 0), `no Dr entry for credit note ${cn}`).toBe(false);
    expect(rows.find((r) => r.VoucherNo === bill)?.Debit, `sale bill ${bill} 1000 Dr`).toBe(1000);
    expect(closing, 'party balance 300.00 Dr (1,000 - 700)').toMatch(/^300\.00\s*Dr/i);
    // Bill outstanding is 300
    const os1 = await os.outstanding(app, party, 'TC_CACC_151_outstanding');
    expect(os1.rows.find((r) => r.BillNo === bill)?.Outstanding, `bill ${bill} outstanding is 300`).toBe(300);
    await os.home(app);
  });
});
