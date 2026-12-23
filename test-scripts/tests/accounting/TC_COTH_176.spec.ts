// TC_COTH_176: Daily flow 5: full receipt against the bill clears the outstanding and raises cash   (P1)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it depended on the TC_COTH_174 bill of 672.00 made by
// another case; this script makes its own bill.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_COTH_176_<time>) with one credit sale
// bill of ₹1,000 (QA_Item_Exempt 20 x 50, 0% GST, lib/outstandingSteps.saleBill, live-verified by FE_OS_004).
// Data notes: company QA GST Billing General. The sheet's 672 is the value of the TC_COTH_174 bill: here the bill is
// ₹1,000 and the receipt is the full bill value, 1,000. Cash book closing = the Cash ledger's closing balance in Ledger
// Master (Alt+L, outstandingMoreSteps.ledgerBalance); the customer's F8 outstanding = the Receivable Ledger Wise
// outstanding (the refs: same report).
// Destructive: saves a sale bill and a receipt, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as ors from '../../lib/outstandingReportSteps';

const AMOUNT = 1000;
const CASH = 'Cash';
/** '1,000.00 Dr' -> 1000, '1,000.00 Cr' -> -1000 */
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);

test('Daily flow 5: full receipt against the bill clears the outstanding and raises cash → new debtor, bill ₹1,000 → Receipt Cash 1,000 → Bill Adjustment balance 1,000.00, tick, Adjusted 1,000.00 → saved → customer balance 0, outstanding 0 → Cash + 1,000',
  { tag: ['@TC_COTH_176', '@p1', '@accounting', '@daily-flow'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_176', createsData: true });
  const party = os.freshName('QA_Party_COTH_176');
  let bill = '';
  let cash0 = 0;

  await test.step("Precondition: the test customer's bill is unpaid; note today's Cash book closing balance", async () => {
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, AMOUNT, { create: true });
    cash0 = signed(await om.ledgerBalance(app, CASH));
    await app.note(`Cash before: ${cash0}`);
  });

  await test.step("1-4. Alt+R 'Receipt Voucher'; Enter on Receipt Mode keeps 'Cash Account'; Space in the ledger cell opens 'Ledger Master', search the customer, Enter; amount 1000, Enter; Enter on the short amount (0)", async () => {
    await os.receiptTo(app, party, AMOUNT);
  });

  await test.step("5. In the 'Bill Adjustment' window read the bill row: Bill No., amount and balance", async () => {
    const row = (await os.adjRows(app)).find((r) => r.ref === bill);
    expect(row, 'the Bill Adjustment window lists the bill').toBeTruthy();
    expect(row!.invoice, 'bill amount 1,000.00').toBe(AMOUNT);
    expect(row!.balance, 'before adjusting, balance 1,000.00').toBe(AMOUNT);
  });

  await test.step("6. Tick the bill; check 'Adjusted Amount' = 1,000.00", async () => {
    await os.adjTick(app, bill);
    expect((await os.adjFooter(app)).adjusted, "'Adjusted Amount' = 1,000.00").toBe(AMOUNT);
  });

  await test.step('7. Press F10 to save the adjustment, then F10 to save the receipt', async () => {
    await os.adjSave(app);
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step('8. Master > Ledger: search the customer, read the balance; press F8 (outstanding)', async () => {
    const bal = await om.ledgerBalance(app, party);
    expect(signed(bal), 'customer balance 0.00').toBe(0);
    const r = await os.outstanding(app, party, 'TC_COTH_176_after', { showAll: true });
    expect(r.rows.filter((x) => x.BillNo === bill && x.Outstanding !== 0).length, 'the outstanding no longer shows the bill').toBe(0);
    expect(r.rows.reduce((s, x) => s + x.Outstanding, 0), 'outstanding 0').toBe(0);
  });

  await test.step("9. Report > Accounts Report > Cash/Bank Books > Cash: read today's closing", async () => {
    const cash1 = signed(await om.ledgerBalance(app, CASH));
    expect(Math.round((cash1 - cash0) * 100) / 100, 'Cash closing = noted figure + 1,000.00').toBe(AMOUNT);
    expect(await ors.receiptListed(app, party), 'the receipt is listed').toBe(true);
  });

  await os.home(app);
});
