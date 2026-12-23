// TC_CACC_105: Space on a bill in Bill Adjustment fills the smaller of balance and pending amount   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec new (no script before).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// Not destructive in its checked steps (Esc without saving), but it creates its own party and bills.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test("Space on a bill in Bill Adjustment fills the smaller of balance and pending amount → new debtor with bills 300 and 700 → Receipt 500 → Space on 300 (300), Space on 700 (200) → Adjusted 500, Pending 0, Selected Bills 2 → Esc",
  { tag: ['@TC_CACC_105', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_105', createsData: true });
  const party = os.freshName('QA_Party_CACC_105');
  let b300 = '';
  let b700 = '';

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Party_Debtor with bills of 300 and 700.", async () => {
    await app.useCompany(os.COMPANY);
    b300 = await os.saleBill(app, party, 300, { create: true });
    b700 = await os.saleBill(app, party, 700);
  });

  await test.step("1-4. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt; In Receipt Mode press Space, pick 'Cash Account' and press Enter; Account = QA_Party_Debtor, Enter; Date, Enter; Amount 500, Enter", async () => {
    await os.receiptTo(app, party, 500);   // Alt+R, Cash Account, the party, 500, Enter: Bill Adjustment
  });

  await test.step("5. In Bill Adjustment press Space on the 300 bill", async () => {
    await os.adjTick(app, b300);
  });

  await test.step("6. Press Space on the 700 bill", async () => {
    await os.adjTick(app, b700);
  });

  await test.step("7. Read Adjusted Amt. of each row and the footer", async () => {
    const rows = await os.adjRows(app);
    await app.screenshot('TC_CACC_105_adjustment');
    expect(rows.find((r) => r.ref === b300)?.adjusted, 'the 300 bill gets 300').toBe(300);
    expect(rows.find((r) => r.ref === b700)?.adjusted, 'the 700 bill gets 200 (what is left of 500)').toBe(200);
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'footer Adjusted Amount 500').toBe(500);
    expect(f.pending, 'footer Pending Amount 0').toBe(0);
    expect(f.selected, "'Selected Bills' 2").toBe(2);
  });

  await test.step("8. Press Esc to close", async () => {
    await os.leave(app);   // Esc without saving
  });


});
