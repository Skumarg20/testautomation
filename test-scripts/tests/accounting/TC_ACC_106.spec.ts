// TC_ACC_106: Sale Return Fully Un-Adjusted Then Re-Adjusted   (P2; scenario OA-040, Bill ₹1,000 / Sale Return ₹400)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 on the proven Outstanding steps (lib/outstandingSteps.ts; flows of FE_OS_016/019/033). The old AI
// script (never run) is replaced. (FE_OS_033 covers a different sheet of the same id: adjust/un-adjust from the BILL;
// this spec follows this sheet: from the RETURN.)
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_106_<time>), Bill A, Sale Return SR1.
// Data notes:
//  - Found live (FE_OS_004, 11-Dec-2026): the sheet's company QA Garment has no 0% item and a rate above M.R.P. is
//    refused, so the company is QA GST Billing General and ₹N = (N / 50) x ₹50 of QA_Item_Exempt (0% GST).
//  - The sheet steps open "Sale Return SR1" but never make it: the script makes SR1 ₹400 adjusted to Bill A (step 6a),
//    the reviewed way (saved first, then opened and saved with Tab -> Bill Adjustment Agst Ref -> tick Bill A -> F10).
//  - Live 14-Dec-2026 (FE_OS_024): for a sale return the prompt read '<n> Amount will be transfered into New Ref.', the
//    sheet says 'into Advance': the amount 400 is checked hard, the word 'Advance' softly (a mismatch still fails the test).
//  - "Nothing outside the test customer's ledger changes" is not checked (the report is read for the new customer only).
// Destructive: creates a sale bill and a sale return, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Sale Return Fully Un-Adjusted Then Re-Adjusted → new Bill-By-Bill customer → Sale Bill ₹1,000 (credit) → Sale Return SR1 ₹400 adjusted → un-adjust (Yes to Advance) → re-adjust 400 to Bill A → Outstanding 600, Advance 0, Grand Total 600',
  { tag: ['@TC_ACC_106', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_106', createsData: true });
  const party = os.freshName('QA_Party_ACC_106');
  let bill = '';
  let cn = '';
  const MODIFY = 'xpath=//ngb-modal-window//button[contains(normalize-space(),"Modify")]';

  await test.step('1. Log in, open company QA Garment and create the new Bill-By-Bill customer for this case', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
    await app.ensureSetting('Mode of Payment required in Sale = Yes');   // precondition; put back by the fixture
  });

  await test.step('2-6. Sale > Bill, Create; pick the test customer; 0% GST item for ₹1,000; save; Mode Of Payment Cash 0 (credit); Bill Adjustment as proposed; Print Close; note Bill A', async () => {
    bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the saved bill has a number (Bill A)').toBeTruthy();
  });

  await test.step('6a. (scenario data the sheet steps leave out) Sale Return SR1 ₹400 for the test customer, saved; opened again and saved with Tab: Bill Adjustment Agst Ref, tick Bill A (Adjusted 400), F10', async () => {
    cn = await os.saleReturn(app, party, 400);
    const f = await os.adjustReturn(app, cn, [bill]);
    expect(f.adjusted, 'SR1 adjusts 400 on Bill A').toBe(400);
  });

  await test.step('7-8. Open Sale > Return list, search Sale Return SR1, click edit (F3 if read-only); press Tab on the empty row and save; in Mode Of Payment keep refund 0 and click SAVE', async () => {
    const alert = await os.openReturn(app, cn);
    await app.note('Alert on opening the adjusted return: ' + (alert || '(none)'));
    await app.click('role=button:F3 Modify', { optional: true, note: 'F3 Modify (only when the return opens read-only)' });
    const said = await os.tabSave(app);
    expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  });

  await test.step('9. In Bill Adjustment click Modify (F3), click the ticked bill and press Space to untick it', async () => {
    await app.click(MODIFY, { optional: true, insideModal: true, note: 'Modify (F3) when the window is read-only' });
    if (!(await os.adjRows(app)).some((x) => x.ref === bill)) await os.adjRefType(app, 'Agst Ref');
    // the saved adjustment may show as not ticked while the footer counts it (FE_OS_033, live): tick until nothing is adjusted
    for (let k = 0; k < 2 && (await os.adjFooter(app)).adjusted > 0; k++) await os.adjTick(app, bill);
    expect((await os.adjFooter(app)).adjusted, 'nothing adjusted after unticking Bill A').toBe(0);
  });

  await test.step('10. Click Save/Update and answer Yes to "<n> Amount will be transfered into Advance. Want to proceed ?"; Close the Print window', async () => {
    const prompt = await os.adjSave(app, 'Yes');
    await app.note('Un-adjust prompt: ' + (prompt || '(none)'));
    expect(prompt, 'un-adjusting asks to move the 400').toMatch(/400(\.00)?\s+Amount will be transfer+ed into/i);
    expect.soft(prompt, 'the 400 goes into Advance (sheet wording)').toMatch(/400(\.00)?\s+Amount will be transfer+ed into Advance/i);
    await os.home(app);
    const r = await os.outstanding(app, party, 'TC_ACC_106_unadjusted', { showAll: true });
    expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'Bill A is back to 1,000 after the un-adjust').toBe(1000);
  });

  await test.step('11-12. Open Sale > Return list, search Sale Return SR1, click edit (F3 if read-only); press Tab on the empty row and save; in Mode Of Payment keep refund 0 and click SAVE', async () => {
    const alert = await os.openReturn(app, cn);
    await app.note('Alert on opening the un-adjusted return: ' + (alert || '(none)'));
    await app.click('role=button:F3 Modify', { optional: true, note: 'F3 Modify (only when the return opens read-only)' });
    const said = await os.tabSave(app);
    expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  });

  await test.step('13. In Bill Adjustment click Modify (F3); if it opens in the Advance view (Ref No AD..), set Reference Type to "Agst Ref" so the bills are listed', async () => {
    await app.click(MODIFY, { optional: true, insideModal: true, note: 'Modify (F3) when the window is read-only' });
    if (!(await os.adjRows(app)).some((x) => x.ref === bill)) await os.adjRefType(app, 'Agst Ref');
  });

  await test.step('14. Untick any other bill; click Bill A, press Space and set Adjusted Amt. to 400', async () => {
    const rows = await os.adjRows(app);
    await app.note('Bill Adjustment rows of SR1: ' + JSON.stringify(rows));
    for (const x of rows) if (x.ref !== bill && x.adjusted > 0) await os.adjTick(app, x.ref);
    const a = rows.find((x) => x.ref === bill);
    expect(a, 'Bill A is offered').toBeTruthy();
    if (a!.adjusted !== 400) await os.adjTick(app, bill);
    if ((await os.adjFooter(app)).adjusted !== 400) await os.adjType(app, bill, 400);
  });

  await test.step('15. Check Pending Amount is 0, click Save/Update; Close the Print window', async () => {
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 400 (not doubled)').toBe(400);
    expect(f.pending, 'Pending Amount 0').toBe(0);
    await os.adjSave(app);
    await os.home(app);
  });

  await test.step('16-17. Outstanding of the test customer (Receivable > Ledger Wise, F7 Show All Ledger): read every row and the Grand Total', async () => {
    const r = await os.outstanding(app, party, 'TC_ACC_106', { showAll: true });
    const o = readOut(r);
    expect(o.outstanding, 'Outstanding (sum of the positive rows) = 600').toBe(600);
    expect(o.negatives.length, 'Advance = 0: no negative row').toBe(0);
    expect(o.grand, 'Grand Total of the Outstanding column = 600').toBe(600);
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'Bill A is listed').toBeTruthy();
    expect(row!.Adjustment, 'Bill A Adjustment counts SR1 once').toBe(400);
  });

  await os.home(app);
});

/** The sheet's read-out: sum of the positive rows, the negative (advance) rows, the Grand Total of the Outstanding column. */
function readOut(r: os.OsReport) {
  const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);
  return {
    outstanding: r.rows.filter((x) => x.Outstanding > 0).reduce((s, x) => s + x.Outstanding, 0),
    advance: -r.rows.filter((x) => x.Outstanding < 0).reduce((s, x) => s + x.Outstanding, 0),
    negatives: r.rows.filter((x) => x.Outstanding < 0),
    grand: r.total ? r.total.Outstanding : r.listed ? signed(r.balance) : 0,
  };
}
