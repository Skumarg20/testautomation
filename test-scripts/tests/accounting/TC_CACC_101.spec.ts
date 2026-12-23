// TC_CACC_101: Receipt from an On Account party saves without the Bill Adjustment window   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// The 1,000 Dr is made with a 1,000 credit sale bill to the new On Account party (rs.saleBillOn).
// 18-Dec-2026 review (manual QA): 'Only 1 to 6 steps are required' -> step 7 (ledger balance read) removed.
// Destructive: saves a sale bill and a receipt for the script's own new party (QA company only).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';
import * as om from '../../lib/outstandingMoreSteps';

test("Receipt from an On Account party saves without the Bill Adjustment window → new On Account debtor, 1,000 Dr (credit bill) → Receipt Cash Account 400 → no Bill Adjustment → 'Receipt Voucher Saved Successfully !'",
  { tag: ['@TC_CACC_101', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_101', createsData: true });
  const party = os.freshName('QA_Party_OnAcc_CACC_101');

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Party_OnAcc (Balancing Method = On Account) with a debit balance of 1000.", async () => {
    await app.useCompany(os.COMPANY);
    await rs.saleBillOn(app, party, 1000, 0, { create: { onAccount: true } });
    const before = await om.ledgerBalance(app, party);
    expect(os.num(before), 'balance before: 1000').toBe(1000);
    expect(before, 'balance before: Dr').toContain('Dr');
  });

  await test.step("1-6. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt; In Receipt Mode press Space, pick 'Cash Account' and press Enter; Account = QA_Party_OnAcc, Enter; Date today, Enter; Amount 400, Enter; Save with End", async () => {
    // Alt+R, Cash Account, the party, 400; Enter: no Bill Adjustment may open; F10 saves and waits for
    // 'Receipt Voucher Saved Successfully'
    const adj = await rs.receiptNoAdjust(app, party, 400);
    expect(adj, 'No Bill Adjustment window opens').toBe(false);
  });

  await os.home(app);
});
