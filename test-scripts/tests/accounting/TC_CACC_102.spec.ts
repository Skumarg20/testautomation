// TC_CACC_102: Changing a ledger from On Account to Bill By Bill makes the adjustment window appear   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// Ledger modify path (Alt+L list, row edit button, 'Modify Party', #ddlBalancingMethod, #btn-Update, 'Record Updated
// Successfully') is copied from masters/TC_MSTR_073 and lib/outstandingReportSteps.createPartyEx (not seen live).
// Destructive: saves a bill and changes the script's own new ledger (QA company only).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test("Changing a ledger from On Account to Bill By Bill makes the adjustment window appear → new On Account debtor with a pending sale bill → Ledger: Modify, Balancing Method = Bill By Bill, Update → Receipt Cash Account 100 → Bill Adjustment lists the bill → Esc",
  { tag: ['@TC_CACC_102', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_102', createsData: true });
  const party = os.freshName('QA_Party_OnAcc_CACC_102');
  let bill = '';
  const rowX = () => `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${party}"]]`;

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Party_OnAcc (On Account) with a pending sale bill.", async () => {
    await app.useCompany(os.COMPANY);
    bill = await rs.saleBillOn(app, party, 1000, 0, { create: { onAccount: true } });
    expect(bill, 'the pending sale bill has a number').toBeTruthy();
  });

  await test.step("1. Open Master > Accounts Master > Ledger", async () => {
    await os.home(app);
    await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
    await app.waitText('Ledger Master');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', party, { note: `Search ${party}` });
    await app.sleep(3);
  });

  await test.step("2. Select QA_Party_OnAcc and press F3 (Modify)", async () => {
    await app.click(rowX(), { note: `Select ${party}` });
    await app.click(`${rowX()}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Modify (F3 / edit)' });
    await app.waitText('Modify Party');
    await app.sleep(2);
    await app.assertValue('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method is On Account before' });
  });

  await test.step("3. Set Balancing Method = Bill By Bill", async () => {
    await app.select('#ddlBalancingMethod', 'Bill By Bill', { insideModal: true, note: 'Balancing Method = Bill By Bill' });
  });

  await test.step("4. Click Update", async () => {
    await app.click('#btn-Update', { note: 'Update' });
    await app.waitText('Record Updated Successfully');
    await app.sleep(2);
    // expected: the ledger saves with Balancing Method Bill By Bill (reopened and read)
    await os.home(app);
    await app.press('Alt+l', { note: 'Ledger list' });
    await app.waitText('Ledger Master');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', party);
    await app.sleep(3);
    await app.click(rowX());
    await app.click(`${rowX()}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Reopen the ledger' });
    await app.waitText('Modify Party');
    await app.sleep(2);
    await app.assertValue('#ddlBalancingMethod', 'Bill By Bill', { note: 'the ledger saved Balancing Method Bill By Bill' });
    await os.home(app);
  });

  await test.step("5-8. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt; In Receipt Mode press Space, pick 'Cash Account' and press Enter; Account = QA_Party_OnAcc, Enter; Date, Enter; Amount 100, Enter", async () => {
    await os.receiptTo(app, party, 100);   // Alt+R, Cash Account, the party, 100, Enter; fails if no 'Bill Adjustment' window opens
  });

  await test.step("9. Press Esc to close without saving", async () => {
    await app.screenshot('TC_CACC_102_adjustment');
    expect(await os.seen(app, 'Bill Adjustment'), 'the receipt now opens the Bill Adjustment window').toBe(true);
    await os.adjRefType(app, 'Agst Ref');
    const rows = await os.adjRows(app);
    await app.note('Rows: ' + JSON.stringify(rows));
    expect(rows.map((r) => r.ref), "it lists the party's pending bill").toContain(bill);
    await os.leave(app);   // Esc without saving
  });


});
