// FE_OS_013: Sale return larger than the bill: bill closes, return keeps the excess as credit   (P2, Edge; was TC_ACC_084)
// Expected: typing 1,300 in Adjusted Amt. shows 'The entered amount cannot exceed the bill value 1000'. After save the
// bill balance is 0; the return's open 300 Cr remains for the party.
// Sheet note (CONFLICT): whether the 300 shows as 'Advance' or as an open credit-note row is not known; the test checks the party balance 300 Cr.
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Sale return larger than the bill keeps the excess as credit → new debtor → Sale Bill 1,000 → Sale Return 1,300 saved → open the return → Tab save → Bill Adjustment Agst Ref → tick the bill (1,000) → typing 1,300 is refused → F10 → Outstanding: bill 0, party 300 Cr',
  { tag: ['@FE_OS_013', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_013', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_013');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  // 2. Sale Return 1,300 -> (Tab save) Bill Adjustment: tick the bill (fills 1,000), try typing 1,300
  const cn = await os.saleReturn(app, party, 1300);
  await os.openReturn(app, cn);
  const said = await os.tabSave(app);
  expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  await os.adjRefType(app, 'Agst Ref');
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'the bill takes 1,000').toBe(1000);
  const msg = await os.adjType(app, bill, 1300);
  await app.note('Typing 1300 said: ' + msg);
  await app.screenshot('FE_OS_013_exceed');
  expect(msg, 'message for an amount above the bill value').toMatch(/cannot exceed the bill value\s*1,?000/i);
  // 3. Set 1,000 -> F10
  if ((await os.adjFooter(app)).adjusted !== 1000) await os.adjType(app, bill, 1000);
  expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount back to 1,000').toBe(1000);
  await os.adjSave(app, 'Yes');
  await os.home(app);

  // 4. Outstanding: bill 0, 300 Cr stays with the party
  const r = await os.outstanding(app, party, 'FE_OS_013');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill balance 0').toBe(0);
  expect(os.num(r.balance), "the return's open 300 remains").toBe(300);
  expect(r.balance, '300 Cr').toContain('Cr');
  await os.home(app);
});
