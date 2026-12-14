// FE_OS_009: Un-adjusting a receipt from its bill: bill reopens, receipt becomes advance   (P1; was TC_ACC_079)
// Expected: bill balance 1,000 again; an advance of 1,000 (Cr) for the party; party total net 0
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Un-adjust a receipt reopens the bill → new debtor → Sale Bill 1,000 → Receipt 1,000 Agst Ref → Receipt list → Modify → Bill Adjustment → unselect the bill → F10 → Yes (Advance) → Save → Outstanding (F7 Show All Ledger): bill 1,000 again, advance 1,000 Cr, party net 0',
  { tag: ['@FE_OS_009', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_009', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_009');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 1000, [bill]);

  // 3. Edit the receipt -> Bill Adjustment -> Space to unselect the bill -> pending 1,000 to Advance -> F10 -> Save
  await os.openReceipt(app, party);
  await os.receiptAmount(app, party, 1000);
  const a = (await os.adjRows(app)).find((x) => x.ref === bill);
  expect(a, 'the adjusted bill is shown in the window').toBeTruthy();
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'nothing adjusted after unselecting').toBe(0);
  const prompt = await os.adjSave(app, 'Yes');
  expect(prompt, 'prompt: the amount goes to Advance').toMatch(/Advance/i);
  await os.receiptCashAndSave(app, 1000);

  // 4. Outstanding: the party nets to 0, so the default list leaves it out -> F7 Show All Ledger -> party -> bill-wise
  const r = await os.outstanding(app, party, 'FE_OS_009', { showAll: true });
  expect(r.listed, 'the party is found (F7 Show All Ledger)').toBe(true);
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row?.Outstanding, 'bill balance 1,000 again').toBe(1000);
  expect(r.rows.some((x) => x.Outstanding === -1000), 'advance row of 1,000 Cr').toBe(true);
  expect(os.num(r.balance), 'party total net 0').toBe(0);
  await os.home(app);
});
