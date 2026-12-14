// FE_OS_003: Bill reduced below an already-adjusted receipt: bill closes, surplus is not lost   (P1, Edge; was TC_ACC_070)
// Expected: bill row Bill Amount 1,000, Balance 0 (bill leaves the report); the 200 surplus of the receipt is still
// visible for the party; party ledger closing = 1,000 - 1,200 = 200 Cr.
// Sheet note (CONFLICT): no source says WHERE the 200 shows (advance row vs unadjusted receipt). The test checks what
// is certain: the bill has no balance, the party balance is 200 Cr, and a 200 Cr amount is offered in the next receipt.
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Bill reduced below its adjusted receipt keeps the surplus → new debtor → Sale Bill 1,500 → Receipt 1,200 Agst Ref the bill → Edit bill to 1,000 → Save → Outstanding: bill has no balance → new Receipt to Bill Adjustment: 200 Cr still there',
  { tag: ['@FE_OS_003', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_003', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_003');

  // 1. Sale bill 1,500
  const bill = await os.saleBill(app, party, 1500, { create: true });
  // 2. Receipt 1,200 -> Bill Adjustment: Agst Ref, Space on the bill (1,200) -> F10 -> Save
  await os.receiptTo(app, party, 1200);
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount').toBe(1200);
  await os.adjSave(app);
  await os.saveReceipt(app);

  // 3. Edit the bill -> 1,000 -> Save
  await os.modifyBill(app, bill, 1000);

  // 4. Outstanding: the bill has no balance left
  const r = await os.outstanding(app, party, 'FE_OS_003');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'the bill has no balance (it leaves the report)').toBe(0);

  // 5. New receipt for the party up to the Bill Adjustment window (not saved): the 200 surplus must not be lost
  await os.receiptTo(app, party, 1);
  const rows = await os.adjRows(app);
  await app.note('Bill Adjustment rows: ' + JSON.stringify(rows));
  await app.screenshot('FE_OS_003_adjustment');
  expect(rows.some((x) => x.balance === 200 && /Cr/.test(x.balanceText)), 'a 200 Cr surplus is still shown for the party').toBe(true);
  await os.leave(app);
});
