// FE_OS_015: Receipt and sale return both adjusted on one bill   (P1; was TC_ACC_086)
// Expected: bill Adjusted 700, Balance 300; no advance
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Receipt and sale return on one bill → new debtor → Sale Bill 1,000 → Receipt 400 Agst Ref → Sale Return 300 saved → open the return → Tab save → Bill Adjustment Agst Ref → tick the bill → F10 → Outstanding: Adjusted 700, Balance 300, no advance',
  { tag: ['@FE_OS_015', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_015', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_015');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 400, [bill]);
  const cn = await os.saleReturn(app, party, 300);
  const f = await os.adjustReturn(app, cn, [bill]);
  expect(f.adjusted, 'the return adjusts 300').toBe(300);

  const r = await os.outstanding(app, party, 'FE_OS_015');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is still outstanding').toBeTruthy();
  expect(row!.Adjustment, 'Adjusted 400 + 300').toBe(700);
  expect(row!.Outstanding, 'Balance').toBe(300);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'no advance').toBe(0);
  await os.home(app);
});
