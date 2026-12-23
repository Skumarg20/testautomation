// TC_CACC_124: Advance receipt adjusted in the next sale bill via Agst Ref   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run). Built on the proven
// Outstanding steps (lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts) used by FE_OS_027, the same flow.
// Company: QA GST Billing General (the YAML's company).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_CACC_124_<time>) and its advance
// receipt of 4,000 (receipt with nothing ticked in Bill Adjustment -> 'transfered into Advance' Yes, the flow FE_OS_010
// passed live; the sheet's Double Entry receipt with Reference Type 'Advance' gives the same advance).
// Data notes (found live, FE_OS_001-020): the sale bill item is QA_Item_Exempt (0% GST, rate 50), not QA_Item_GST12, so
// the Bill Amount is exactly qty x 50 = 5,000 (100 x 50), above 4,000, and Outstanding = 5,000 - 4,000 = 1,000.
// Reviewer's remark (Outstanding sheet): Bill Adjustment does not open while a sale bill is first saved; the saved bill
// is opened again and saved with the Tab key, which opens Bill Adjustment (om.openAdjustment).
// Destructive: creates a party, a receipt and a sale bill, only in the QA company.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const ADVANCE = 4000;
const BILL = 5000;

test('Advance receipt adjusted in the next sale bill via Agst Ref',
  { tag: ['@TC_CACC_124', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_124', createsData: true });
  const party = os.freshName('QA_Party_CACC_124');
  let bill = '';
  let rows: os.AdjRow[] = [];

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await om.newParty(app, party);
    // precondition: the advance receipt of 4,000 from the party
    const prompt = await om.advanceReceipt(app, party, ADVANCE);
    expect(prompt, 'the 4,000 receipt is kept as an advance').toMatch(/Advance/i);
  });

  await test.step(`2-3. Open Sale > Bill, Party ${party}; load the item so the bill is above 4000 (note the Bill Amount)`, async () => {
    bill = await os.saleBill(app, party, BILL);
    expect(bill, 'the bill has a number').toBeTruthy();
  });

  await test.step("4-5. While saving press Tab so the 'Bill Adjustment' window opens; Reference Type: Agst Ref", async () => {
    rows = await om.openAdjustment(app, 'bill', bill);
  });

  await test.step('6. Tick (Space) the advance receipt of 4000', async () => {
    const adv = om.advanceRow(rows, ADVANCE);
    expect(adv, 'the 4,000 Cr advance is offered').toBeTruthy();
    await os.adjTick(app, adv!.ref);
    expect((await os.adjFooter(app)).adjusted, 'the advance adjusts 4,000').toBe(ADVANCE);
  });

  await test.step('7. Click Save in the window, then finish the bill (Cash Account 0 in Mode Of Payment if it opens; Close the Print window)', async () => {
    await os.adjSave(app);
    await os.home(app);
  });

  await test.step(`8. Open Report > Outstanding Report > Receivable > Ledger Wise and open ${party}`, async () => {
    const r = await os.outstanding(app, party, 'TC_CACC_124');
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'the new bill is in the outstanding').toBeTruthy();
    expect(row!.Adjustment, 'the new bill row shows Adjustment 4000').toBe(ADVANCE);
    expect(row!.Outstanding, 'Outstanding = Bill Amount - 4000').toBe(BILL - ADVANCE);
    expect(r.rows.filter((x) => x.Outstanding < 0).length, 'the advance no longer shows as a separate advance').toBe(0);
  });

  await os.home(app);
});
