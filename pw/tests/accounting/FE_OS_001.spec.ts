// FE_OS_001: Credit sale bill creates one outstanding row equal to the bill total   (P1, Functional; was TC_ACC_067)
// Expected: one row for the bill: Bill Amount 1,000, Adjusted 0, Balance 1,000; Due Date = bill date (Credit Days 0); party total 1,000 Dr
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Credit sale bill makes one outstanding row → new Bill-By-Bill debtor → Sale Bill QA_Item_Exempt 20 x 50 = 1,000 → Save (F10) → Outstanding Receivable (Alt+O) → party → Enter → Bill Amount 1,000, Adjusted 0, Balance 1,000, Due Date today, party 1,000 Dr',
  { tag: ['@FE_OS_001', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_001', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_001');

  // 1. Sale > Bill > Create (Alt+N): new party, QA_Item_Exempt 20 x 50 = 1,000 -> Save (F10)
  const bill = await os.saleBill(app, party, 1000, { create: true });

  // 2. Outstanding Receivable Ledger Wise (Alt+O) -> the party -> Enter -> bill-wise view
  const r = await os.outstanding(app, party, 'FE_OS_001');
  expect(r.listed, 'the party is in the Outstanding Receivable list').toBe(true);
  expect(r.rows.length, 'one row for the bill').toBe(1);
  expect(r.rows[0].BillNo).toBe(bill);
  expect(r.rows[0].BillAmt, 'Bill Amount').toBe(1000);
  expect(r.rows[0].Adjustment, 'Adjusted').toBe(0);
  expect(r.rows[0].Outstanding, 'Balance').toBe(1000);
  expect(r.rows[0].DueDate, 'Due Date = bill date + Credit Days 0').toBe(os.todayDash());
  expect(os.num(r.balance), 'party total').toBe(1000);
  expect(r.balance, 'party total is Dr').toContain('Dr');
  await os.home(app);
});
