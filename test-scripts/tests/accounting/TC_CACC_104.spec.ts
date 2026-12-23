// TC_CACC_104: Saving the adjustment with an unadjusted remainder asks to transfer it into Advance   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// The party outstanding is read in Outstanding Receivable (Alt+O) bill-wise, the proven report of the FE_OS specs, instead
// of Master > Ledger F8 (same bill-wise outstanding).
// Destructive: saves a bill and a receipt for the script's own new party (QA company only).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test("Saving the adjustment with an unadjusted remainder asks to transfer it into Advance → new debtor with one bill of 500 → Receipt 800 → Space: Adjusted 500, Pending 300 → F10: '300 Amount will be transfered into Advance' → Yes → saved → outstanding: bill gone, 300 advance",
  { tag: ['@TC_CACC_104', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_104', createsData: true });
  const party = os.freshName('QA_Party_CACC_104');
  let bill = '';

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Party_Debtor with one pending bill of 500.", async () => {
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, 500, { create: true });
  });

  await test.step("1-4. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt; In Receipt Mode press Space, pick 'Cash Account' and press Enter; Account = QA_Party_Debtor, Enter; Date, Enter; Amount 800, Enter", async () => {
    await os.receiptTo(app, party, 800);   // Alt+R, Cash Account, the party, 800, Enter: Bill Adjustment
  });

  await test.step("5. In Bill Adjustment press Space on the 500 bill (Adjusted Amount 500, Pending Amount 300)", async () => {
    await os.adjTick(app, bill);
    const f = await os.adjFooter(app);
    expect(f.adjusted, 'Adjusted Amount 500').toBe(500);
    expect(f.pending, 'Pending Amount 300').toBe(300);
  });

  await test.step("6-7. Press F10 / click Save; Read the prompt and click Yes (Proceed)", async () => {
    const prompt = await os.adjSave(app, 'Yes');   // F10, then Yes (Proceed)
    expect(prompt, "prompt '300 Amount will be transfered into Advance. Want to proceed ?'").toMatch(/300(\.00)?\s+Amount will be transfer+ed into Advance\. Want to proceed \?/i);
  });

  await test.step("8. Save the receipt with End", async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await test.step("9. Open the party outstanding (Master > Ledger, F8)", async () => {
    const r = await os.outstanding(app, party, 'TC_CACC_104', { showAll: true });
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row ? row.Outstanding : 0, '500 adjusted: the bill leaves the outstanding').toBe(0);
    expect(r.rows.filter((x) => x.Outstanding < 0).map((x) => x.Outstanding), '300 shown as an advance (negative row)').toEqual([-300]);
  });

  await os.home(app);
});
