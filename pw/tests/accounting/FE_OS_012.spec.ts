// FE_OS_012: Sale return adjusted against the bill reduces it (partial 300; full 1,000 closes it)   (P1; was TC_ACC_082/083)
// Expected: party 1: bill balance 700 (Adjusted 300). Party 2: bill balance 0, party not listed; no advance in either
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Sale return adjusted to the bill reduces it → new debtor → Sale Bill 1,000 → Sale Return 300 (saved, no adjustment window) → open the return → Tab save → Bill Adjustment Agst Ref → tick the bill → F10 → Outstanding 700 → second debtor: Bill 1,000 + Return 1,000 adjusted → not outstanding',
  { tag: ['@FE_OS_012', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_012', createsData: true });
  await app.useCompany(os.COMPANY);
  const party1 = os.freshName('QA_Party_OS_012A');
  const party2 = os.freshName('QA_Party_OS_012B');

  // 1. Sale bill 1,000
  const bill1 = await os.saleBill(app, party1, 1000, { create: true });
  // 2. Sale > Return (Credit Note): 6 x 50 = 300 -> Save; then Tab save -> Bill Adjustment: Agst Ref, tick the bill, 300 -> F10
  const cn1 = await os.saleReturn(app, party1, 300);
  let f = await os.adjustReturn(app, cn1, [bill1]);
  expect(f.selected, 'Selected Bills').toBe(1);
  expect(f.adjusted, 'Adjusted Amount').toBe(300);
  // 3. Outstanding of party 1
  let r = await os.outstanding(app, party1, 'FE_OS_012_partial');
  const row = r.rows.find((x) => x.BillNo === bill1);
  expect(row, 'the bill is still outstanding').toBeTruthy();
  expect(row!.Adjustment, 'Adjusted').toBe(300);
  expect(row!.Outstanding, 'Balance').toBe(700);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'no advance row').toBe(0);

  // 4. Second fresh party: bill 1,000, return 1,000 adjusted fully
  const bill2 = await os.saleBill(app, party2, 1000, { create: true });
  const cn2 = await os.saleReturn(app, party2, 1000);
  f = await os.adjustReturn(app, cn2, [bill2]);
  expect(f.adjusted, 'Adjusted Amount').toBe(1000);
  // 5. Outstanding of party 2
  r = await os.outstanding(app, party2, 'FE_OS_012_full');
  expect(r.rows.filter((x) => x.Outstanding !== 0).length, 'bill closed and no advance').toBe(0);
  expect(r.listed ? os.num(r.balance) : 0, 'party not listed / 0').toBe(0);
  await os.home(app);
});
