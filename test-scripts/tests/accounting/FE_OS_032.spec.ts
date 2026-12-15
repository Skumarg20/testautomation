// FE_OS_032: Receipt and return both adjusted; deleting the receipt keeps the return adjustment   (P1; was TC_ACC_155)
// Expected: bill balance 700 (return 300 still adjusted)
// Reviewer remark of the sheet's sale-return cases (FE_OS_012-019, 024, 026) applied: the return is saved first, then
// opened and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Deleting the receipt keeps the return adjustment → new debtor → Sale Bill 1,000 → Receipt 400 Agst Ref → Sale Return 300 saved → open → Tab save → Agst Ref tick the bill → F10 → Receipt list → Delete → Yes → Outstanding: Adjusted 300, Balance 700',
  { tag: ['@FE_OS_032', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_032', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_032');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 400, [bill]);
  const cn = await os.saleReturn(app, party, 300);
  const f = await os.adjustReturn(app, cn, [bill]);
  expect(f.adjusted, 'the return adjusts 300').toBe(300);

  // 4. Delete the receipt
  await os.deleteReceipt(app, party);

  // 5. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_032');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is outstanding').toBeTruthy();
  expect(row!.Adjustment, 'return 300 still adjusted').toBe(300);
  expect(row!.Outstanding, 'bill balance 700').toBe(700);
  await os.home(app);
});
