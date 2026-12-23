// TC_CACC_106: Bill Adjustment search box filters bills by bill number   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// Not destructive in its checked steps (Esc without saving), but it creates its own party and bills.
// QUESTION: the Bill Adjustment window's search box has no id known from a live run: the visible input whose placeholder
// says 'search' in the window is used.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test("Bill Adjustment search box filters bills by bill number → new debtor with five pending bills → Receipt 100 → type one bill number in the search: only that bill → clear: all five again → Esc",
  { tag: ['@TC_CACC_106', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_106', createsData: true });
  const party = os.freshName('QA_Party_CACC_106');
  const bills: string[] = [];
  const SEARCH = 'xpath=(//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]])[last()]//input[contains(translate(@placeholder,"SEARCH","search"),"search")]';

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Party_Debtor with five pending bills.", async () => {
    await app.useCompany(os.COMPANY);
    for (const [i, amount] of [100, 200, 300, 400, 500].entries()) bills.push(await os.saleBill(app, party, amount, { create: i === 0 }));
    expect(new Set(bills).size, 'five different bills').toBe(5);
  });

  await test.step("1-4. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt; In Receipt Mode press Space, pick 'Cash Account' and press Enter; Account = QA_Party_Debtor, Enter; Date, Enter; Amount 100, Enter", async () => {
    await os.receiptTo(app, party, 100);   // Alt+R, Cash Account, the party, 100, Enter: Bill Adjustment
    expect((await os.adjRows(app)).map((r) => r.ref), 'all five bills before the search').toEqual(expect.arrayContaining(bills));
  });

  await test.step("5. In Bill Adjustment type one bill number in the search box", async () => {
    await app.fill(SEARCH, bills[2], { insideModal: true, note: `Search ${bills[2]}` });
    await app.sleep(2);
    const rows = await os.adjRows(app);
    await app.screenshot('TC_CACC_106_search');
    expect(rows.map((r) => r.ref), 'only the bill with that number is shown').toEqual([bills[2]]);
  });

  await test.step("6. Clear the search box", async () => {
    await app.fill(SEARCH, '', { insideModal: true, note: 'Clear the search' });
    await app.sleep(2);
    const rows = await os.adjRows(app);
    expect(rows.map((r) => r.ref), 'all five bills are shown again').toEqual(expect.arrayContaining(bills));
    expect(rows.length, 'five rows').toBe(5);
  });

  await test.step("7. Press Esc to close", async () => {
    await os.leave(app);   // Esc without saving
  });


});
