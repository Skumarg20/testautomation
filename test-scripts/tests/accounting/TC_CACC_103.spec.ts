// TC_CACC_103: Adjusting more than a bill's balance shows 'The entered amount cannot exceed the bill value'   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// Not destructive in its checked steps (Esc without saving), but it creates its own party and bills.
// Live 14-Dec-2026 (FE_OS_029) the refusal's number was not the expected one in another flow: the words are checked hard,
// the number 500 softly (a failure there is still reported).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test("Adjusting more than a bill's balance shows 'The entered amount cannot exceed the bill value' → new debtor with a pending bill of 500 → Receipt 800 → Space on the bill → Adjusted Amt. 600 → refused, stays at most 500 → Esc",
  { tag: ['@TC_CACC_103', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_103', createsData: true });
  const party = os.freshName('QA_Party_CACC_103');
  let bill = '';

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Party_Debtor (Bill By Bill) with a pending bill of 500.", async () => {
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, 500, { create: true });
  });

  await test.step("1-4. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt; In Receipt Mode press Space, pick 'Cash Account' and press Enter; Account = QA_Party_Debtor, Enter; Date, Enter; Amount 800, Enter", async () => {
    await os.receiptTo(app, party, 800);   // Alt+R, Cash Account, the party, 800, Enter: Bill Adjustment
  });

  await test.step("5. In Bill Adjustment click the 500 bill and press Space", async () => {
    await os.adjTick(app, bill);
    expect((await os.adjRows(app)).find((r) => r.ref === bill)?.adjusted, 'Space fills 500').toBe(500);
  });

  await test.step("6. In Adjusted Amt. type 600 and press Enter", async () => {
    const said = await os.adjType(app, bill, 600);
    await app.note('After 600: ' + said);
    await app.screenshot('TC_CACC_103_refused');
    expect(said, "message 'The entered amount cannot exceed the bill value'").toMatch(/The entered amount cannot exceed the bill value/i);
    expect.soft(said, 'the message names the bill value 500').toMatch(/cannot exceed the bill value\s*500/i);
    const adj = (await os.adjRows(app)).find((r) => r.ref === bill)?.adjusted ?? 0;
    expect(adj, '600 is not accepted').not.toBe(600);
    expect(adj, 'Adjusted Amt. stays at most 500').toBeLessThanOrEqual(500);
  });

  await test.step("7. Press Esc to close without saving", async () => {
    await os.leave(app);   // Esc without saving
  });


});
