// FE_OS_028: Only part of an advance adjusted against a bill   (P2; was TC_ACC_130)
// Expected: message 'Bill Value is 800 but only 300 has been Adjusted.'; bill balance 500; advance 700
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale bill is created. The bill is saved
// first; then it is opened again and saved with the Tab key, which opens Bill Adjustment.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Part of an advance adjusted against a bill → new debtor → Receipt 1,000 as Advance → Sale Bill 800 saved → open → Tab save → Agst Ref → tick the advance → Adjusted Amt. 300 → F10 → "Bill Value is 800 but only 300 has been Adjusted." → Yes → Outstanding: bill 500, advance 700',
  { tag: ['@FE_OS_028', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_028', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_028');
  await om.newParty(app, party);

  // 1. Receipt 1,000 Advance -> Save
  await om.advanceReceipt(app, party, 1000);

  // 2. Sale Bill 800 -> (remark) open, Tab save -> Agst Ref -> tick advance -> Adjusted Amt. 300 -> F10 (confirm) -> Save
  const bill = await os.saleBill(app, party, 800);
  const rows = await om.openAdjustment(app, 'bill', bill);
  const adv = om.advanceRow(rows, 1000);
  expect(adv, 'the 1,000 Cr advance is offered').toBeTruthy();
  await os.adjTick(app, adv!.ref);
  await os.adjType(app, adv!.ref, 300);
  expect((await os.adjFooter(app)).adjusted, 'adjusted 300').toBe(300);
  const msg = await os.adjSave(app, 'Yes');
  await app.note('Confirmation on F10: ' + msg);
  // TODO live: confirm the confirmation's buttons (adjSave answers it with Yes = keep the partial adjustment)
  // Live 14-Dec-2026 MargBooks asks "500.00 Amount will be transfered into New Ref. Want to proceed ?" (Proceed / Cancel)
  // instead of the sheet's message: checked softly, so the balances below are still checked.
  expect.soft(msg, 'confirmation text').toContain('Bill Value is 800 but only 300 has been Adjusted');
  await os.home(app);

  // 3. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_028');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is outstanding').toBeTruthy();
  expect(row!.Outstanding, 'bill balance 500').toBe(500);
  expect(r.rows.some((x) => x.Outstanding === -700), 'advance 700').toBe(true);
  await os.home(app);
});
