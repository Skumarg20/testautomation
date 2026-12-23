// TC_ACC_131: Advance Modify (Decrease Amount)   (P2; scenario OA-065: Advance ₹1,000 → modified to ₹700)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run). Built on the proven Outstanding steps (lib/outstandingSteps.ts: advance receipt as
// FE_OS_010, receipt list / modify as FE_OS_007).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_131_<time>) and its advance receipt.
// Data notes: the sheet's company QA Garment is replaced by QA GST Billing General (os.COMPANY), the company of the proven
// Outstanding steps (TC_ACC_072 / FE_OS_004, 11-Dec-2026). Reference Type 'Advance' is chosen when the window offers it; when
// not, F10 with no bill selected moves the amount to Advance (FE_OS_010).
// Known issue (sheet expected 2, workbook remark "System not allowd to decreased amount"; pack OA-065 'Needs decision'): the
// app kept 1,000. The sheet's expected result (advance 700) is asserted; a refusal message is put in the log.
// Destructive: creates and modifies a receipt, only in the QA company, for its own new party.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

/** Outstanding Receivable > Ledger Wise, F7 Show All Ledger, the party's bill-wise rows (the same view as Master > Ledger F8).
 *  open = the sum of the positive Outstanding rows; advance = minus the sum of the negative rows; bill(no) = 0 when the row is gone. */
async function report(app: App, party: string, shot: string) {
  const r = await os.outstanding(app, party, shot, { showAll: true });
  const neg = r.rows.filter((x) => x.Outstanding < 0);
  return {
    ...r,
    neg,
    open: r.rows.filter((x) => x.Outstanding > 0).reduce((s, x) => s + x.Outstanding, 0),
    advance: -neg.reduce((s, x) => s + x.Outstanding, 0),
    bill: (no: string) => r.rows.find((x) => x.BillNo === no)?.Outstanding ?? 0,
  };
}

/** Accounting Trans. > Receipt > Create: Cash Account, the party, `amount`, Enter, Enter -> Bill Adjustment: Reference Type
 *  'Advance' (optional: when the list has no 'Advance', F10 with no bill selected moves it to Advance, as FE_OS_010 passed
 *  live) -> F10 -> End/Save. Returns the advance prompt, if one came. */
async function advanceReceipt(app: App, party: string, amount: number): Promise<string> {
  await os.receiptTo(app, party, amount);
  await app.select('#drpRefType', 'Advance', { insideModal: true, optional: true, note: "Reference Type 'Advance'" });
  await app.sleep(1);
  expect((await os.adjFooter(app)).selected, 'no bill selected').toBe(0);
  const prompt = await os.adjSave(app, 'Yes');
  await app.note('Advance receipt: ' + (prompt || '(no prompt)'));
  await os.saveReceipt(app);
  return prompt;
}

/** Accounting Trans. > Receipt (list) -> the party's receipt of `amount` (the list's Amount column) -> Enter (opened). */
async function openReceiptOf(app: App, party: string, amount: number): Promise<void> {
  await os.home(app);
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  const row = `(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]]`
    + `[.//div[@col-id="tmp_amount" and contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]])[1]`;
  await app.click(`xpath=${row}//div[@col-id="tmp_ledgername"]`, { note: `Receipt ${amount} of ${party}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
}

/** In the opened receipt: F3 Modify -> the customer's Credit amount: Ctrl+A, `amount`, Enter. For an advance receipt Bill
 *  Adjustment may not open (the sheet: "then continue"); when it opens it is saved with F10 (the advance prompt: Proceed).
 *  Then the Cash Account Debit = `amount` and F10 / End. Returns every toast seen, so a refusal is on record. */
async function modifyAdvance(app: App, party: string, amount: number): Promise<{ window: boolean; said: string }> {
  const toasts = os.watchToasts(app);
  await app.click('role=button:F3 Modify', { note: 'F3 Modify' });
  await app.sleep(2);
  const cr = `xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="${party}"]]//div[@col-id="crAmount"]`;
  await app.click(cr, { note: 'Party line: Credit amount' });
  await app.sleep(1);
  await app.press('Control+A', { target: `${cr}//input` });
  for (const ch of String(amount)) await app.press(ch, { target: `${cr}//input`, note: `Credit ${amount}` });
  await app.press('Enter', { target: `${cr}//input`, note: `Credit ${amount}` });
  await app.sleep(3);
  const window = await os.seen(app, 'Bill Adjustment');
  if (window) await app.note('Bill Adjustment on the modified advance: ' + ((await os.adjSave(app, 'Yes')) || '(no prompt)'));
  const dr = `xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="drAmount"]`;
  await app.click(dr, { note: 'Cash Account line: Debit amount' });
  await app.sleep(1);
  await app.press('Control+A', { target: `${dr}//input` });
  for (const ch of String(amount)) await app.press(ch, { target: `${dr}//input`, note: `Debit ${amount}` });
  await app.press('Enter', { target: `${dr}//input`, note: `Debit ${amount}` });
  await app.sleep(1);
  await app.press('F10', { note: 'Save the receipt (F10 / End)' });
  for (let t = 0; t < 30 && !/Successfully|not allow|cannot|can't/i.test(await toasts()); t++) await app.sleep(0.5);
  const said = await toasts();
  await app.note(`Modified advance ${amount}: ${said || '(no message)'}`);
  await os.home(app);
  return { window, said };
}

test('Advance Modify (Decrease Amount) → new Bill-By-Bill customer → Advance receipt 1,000 → modify the receipt to 700 → Outstanding 0, Advance 700 (one negative row)',
  { tag: ['@TC_ACC_131', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_131', createsData: true });
  const party = os.freshName('QA_Party_ACC_131');

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await om.newParty(app, party);      // the case's new customer (precondition)
  });

  await test.step('2-5. Receipt > Create; Cash Account; the case\'s customer; Amount 1000, Enter, Enter; Reference Type = Advance, F10; End to save; note ADV', async () => {
    await advanceReceipt(app, party, 1000);
  });

  await test.step('6-8. Receipt (list), search ADV, open it, F3 Modify; Credit amount Ctrl+A, 700, Enter (Bill Adjustment may not open); Cash Account Debit 700; End to save', async () => {
    await openReceiptOf(app, party, 1000);
    const m = await modifyAdvance(app, party, 700);
    // UNVERIFIED in the sheet: how the app refuses the decrease (message, field). Whatever it said is in the log above.
    expect(m.said, 'the modified receipt (700) is saved; if the decrease is refused, the message is recorded here').toMatch(/Successfully/i);
  });

  await test.step('9-10. Bill-wise outstanding of the case\'s customer (F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await report(app, party, 'TC_ACC_131');
    await app.note(`Advance shown after the decrease: ${r.advance}`);
    expect(r.open, 'Outstanding (sum of the positive rows) = 0: no open bill row').toBe(0);
    expect(r.neg.map((x) => x.Outstanding), 'the advance becomes 700 (one negative row)').toEqual([-700]);
    expect(r.advance, 'Advance (negative rows) = 700').toBe(700);
  });

  await os.home(app);
});
