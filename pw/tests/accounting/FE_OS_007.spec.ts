// FE_OS_007: Modifying an adjusted receipt re-computes the bill balance (400 -> 700, then 700 -> 1,200 with excess to advance)   (P1; was TC_ACC_076/077)
// Expected: after 700 the balance is 300; after 1,200 the bill balance is 0 and the party has an advance of 200 (200 Cr)
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Modify adjusted receipt re-computes the bill → new debtor → Sale Bill 1,000 → Receipt 400 Agst Ref → Receipt list → Modify 700, Adjusted 700 → Outstanding balance 300 → Modify 1,200, Adjusted 1,000, Yes to Advance → Outstanding: bill 0, party 200 Cr',
  { tag: ['@FE_OS_007', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_007', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_007');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 400, [bill]);

  // 3. Receipt list -> edit the receipt -> amount 700 -> Bill Adjustment Adjusted 700 -> F10 -> Save
  await os.openReceipt(app, party);
  await os.receiptAmount(app, party, 700);
  let a = (await os.adjRows(app)).find((x) => x.ref === bill);
  if (!a || a.adjusted !== 700) { if (a && a.adjusted > 0) await os.adjTick(app, bill); await os.adjTick(app, bill); }
  expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 700').toBe(700);
  await os.adjSave(app);
  await os.receiptCashAndSave(app, 700);
  // 4. Outstanding: 1,000 - 700 = 300
  let r = await os.outstanding(app, party, 'FE_OS_007_700');
  expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'balance after 700').toBe(300);

  // 5. Edit again -> 1,200 -> Adjusted 1,000 -> F10 -> Yes to the Advance prompt -> Save
  await os.openReceipt(app, party);
  await os.receiptAmount(app, party, 1200);
  a = (await os.adjRows(app)).find((x) => x.ref === bill);
  if (!a || a.adjusted !== 1000) { if (a && a.adjusted > 0) await os.adjTick(app, bill); await os.adjTick(app, bill); }
  expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 1,000').toBe(1000);
  const prompt = await os.adjSave(app, 'Yes');
  expect(prompt, 'Advance prompt for the excess 200').toMatch(/Advance/i);
  await os.receiptCashAndSave(app, 1200);
  // 6. Outstanding: bill 0, advance 200
  r = await os.outstanding(app, party, 'FE_OS_007_1200');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill balance 0').toBe(0);
  expect(os.num(r.balance), 'party 200').toBe(200);
  expect(r.balance, 'party 200 Cr').toContain('Cr');
  await os.home(app);
});
