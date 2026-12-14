// FE_OS_014: Return on a fully received bill stays as party credit   (P2; was TC_ACC_085)
// Expected: bill not listed (balance 0); a 400 Cr credit for the party; ledger 400 Cr
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Here there is no open bill, so the return stays unadjusted (New Ref): saving it is the whole step.
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Return on a fully received bill stays as party credit → new debtor → Sale Bill 1,000 → Receipt 1,000 Agst Ref → Sale Return 400 saved (no open bill, stays unadjusted) → Outstanding: bill not listed, party 400 Cr',
  { tag: ['@FE_OS_014', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_014', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_014');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 1000, [bill]);
  // 3. Sale Return 400 -> kept unadjusted
  await os.saleReturn(app, party, 400);

  // 4. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_014');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill not listed (balance 0)').toBe(0);
  expect(r.listed, 'the party is listed with its 400 credit').toBe(true);
  expect(os.num(r.balance), 'party credit 400').toBe(400);
  expect(r.balance, '400 Cr').toContain('Cr');
  await os.home(app);
});
