// TC_CACC_133: Deleting a sale bill with an adjusted receipt is refused until the adjustment is rolled back   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; shared party QA_Pg_12).
// Built on the proven Outstanding steps (lib/outstandingSteps.ts): FE_OS_030 runs the same flow and saw the server's
// message live on 14-Dec-2026: "Can't Delete/Cancel Bill, Adjustment Available, Please Rollback The Adjusted Bill And Try Deleting".
// Company: QA GST Billing General (os.COMPANY: the company the steps ran in; the sheet says QA Billing General).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_CACC_133_<time>), a credit sale bill of
// 1,000 (QA_Item_Exempt 20 x 50, 0% GST, found live) and a receipt of 400 adjusted 'Agst Ref' against it.
// Destructive: creates a party, a bill and a receipt (the delete is refused, so they stay), only in the QA company.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Deleting a sale bill with an adjusted receipt is refused until the adjustment is rolled back',
  { tag: ['@TC_CACC_133', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_133', createsData: true });
  const party = os.freshName('QA_Party_CACC_133');
  let bill = '';
  let said = '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    // precondition: a sale bill of 1,000 and a receipt of 400 adjusted against it (Agst Ref)
    bill = await os.saleBill(app, party, 1000, { create: true });
    await os.receipt(app, party, 400, [bill]);
  });

  await test.step('2-3. Open Sale > Bill list (GST Invoice List) and find the bill; open the row menu (three dots) and click Delete; answer Yes', async () => {
    said = await os.deleteBill(app, bill);
  });

  await test.step('4. Read the message', async () => {
    await app.note('Delete answer: ' + said);
    await app.screenshot('TC_CACC_133_delete');
    expect(said, "message 'Can't Delete/Cancel Bill, Adjustment Available, Please Rollback the Adjusted Bill and Try Deleting'")
      .toMatch(/Can'?t Delete\/Cancel Bill, Adjustment Available, Please Rollback the Adjusted Bill and Try Deleting/i);
    await os.okAlerts(app);
  });

  await test.step('5. Search the bill again in the list', async () => {
    await os.saleBillList(app);
    expect(await os.inList(app, bill), 'the bill is still listed').toBe(true);
    const r = await os.outstanding(app, party, 'TC_CACC_133');
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'the bill is still outstanding').toBeTruthy();
    expect(row!.Adjustment, 'the receipt adjustment is unchanged (400)').toBe(400);
    expect(row!.Outstanding, 'the bill balance stays 600').toBe(600);
  });

  await os.home(app);
});
