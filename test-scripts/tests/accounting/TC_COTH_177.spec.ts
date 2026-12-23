// TC_COTH_177: Daily flow 6: partial receipt leaves the remaining balance on the same bill   (P1)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used the shared QA_Party_B2B and an item at a rate of
// its own; this script uses the live-verified Outstanding steps (lib/outstandingSteps.ts, FE_OS_004 / FE_OS_006).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_COTH_177_<time>); the bill of
// ₹1,000.00 is QA_Item_Exempt 20 x 50 (0% GST: Invoice Value = 1,000.00, as the sheet asks).
// Data notes: company QA GST Billing General. The customer's F8 outstanding = the Receivable Ledger Wise bill-wise view
// (the refs: same report); the ledger balance = Ledger Master (Alt+L) closing balance.
// Destructive: saves a sale bill and one receipt of 400 (the second receipt is left unsaved), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const BILL = 1000;
const FIRST = 400;
const SECOND = 100;

test('Daily flow 6: partial receipt leaves the remaining balance on the same bill → bill ₹1,000 → receipt 400 adjusted → outstanding 1,000 / 400 / 600 → second receipt 100: Bill Adjustment balance 600.00 Dr → left unsaved → ledger 600.00 Dr',
  { tag: ['@TC_COTH_177', '@p1', '@accounting', '@daily-flow'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_177', createsData: true });
  const party = os.freshName('QA_Party_COTH_177');
  let bill = '';

  await test.step('1. Create the sale bill (Alt+N, customer, item, qty / rate so Invoice Value = 1,000.00), save with F10, note the Bill No.', async () => {
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, BILL, { create: true });   // checks Invoice Value 1,000.00 before the save
    expect(bill, 'Bill No. noted').toBeTruthy();
  });

  await test.step('2-4. Press Alt+R: Receipt Voucher; Receipt Mode Cash Account (Enter); Space in the ledger cell, pick the customer, Enter; Amount 400, Enter, Enter', async () => {
    await os.receiptTo(app, party, FIRST);
  });

  await test.step("5. In 'Bill Adjustment' tick the 1,000 bill; check Adjusted Amount 400.00; F10, then F10 to save the receipt", async () => {
    await os.adjTick(app, bill);
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 400.00').toBe(FIRST);
    await os.adjSave(app);
    await os.saveReceipt(app);
  });

  await test.step('6. Master > Ledger, highlight the customer, press F8: read the bill row', async () => {
    const r = await os.outstanding(app, party, 'TC_COTH_177_after_400');
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'the bill is outstanding').toBeTruthy();
    expect(row!.BillAmt, 'BillAmt 1,000.00').toBe(BILL);
    expect(row!.Adjustment, 'Adjustment 400.00').toBe(FIRST);
    expect(row!.Outstanding, 'Outstanding 600.00').toBe(BILL - FIRST);
  });

  await test.step('7. Press Alt+R again for a second receipt, same customer, amount 100, Enter, Enter', async () => {
    await os.receiptTo(app, party, SECOND);
  });

  await test.step("8. In the 'Bill Adjustment' window read the bill's balance; then press Esc and leave without saving (Yes)", async () => {
    const row = (await os.adjRows(app)).find((r) => r.ref === bill);
    expect(row, 'the second receipt offers the same bill').toBeTruthy();
    expect(row!.balance, 'balance 600.00 (not the invoice amount 1,000)').toBe(BILL - FIRST);
    expect(row!.balanceText, 'balance 600.00 Dr').toMatch(/Dr/i);
    await os.leave(app);   // Esc + 'Transaction data will be loss?' Yes
    const bal = await om.ledgerBalance(app, party);
    expect(os.num(bal), 'customer ledger balance 600.00').toBe(BILL - FIRST);
    expect(bal, 'customer ledger balance is Dr').toMatch(/Dr/i);
    await os.home(app);
    await app.openScreen('receipt', { note: 'Receipt Voucher List' });
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    const n = await app.page.locator(`xpath=//div[@role="row"]//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]`).count();
    expect(n, 'the second receipt is not saved (one receipt of the customer)').toBe(1);
  });

  await os.home(app);
});
