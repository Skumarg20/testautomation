// FE_OS_025: Receipt after a bill-time part-payment sees only the remaining balance (incl. excess -> advance)   (P1; was TC_ACC_116, merged 117)
// Expected: Party 1: Balance 200. Party 2: bill balance 0, advance 100
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// Control Room 'Mode of Payment required in Sale' = Yes (put back after the test). Two fresh parties.
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Receipt after a bill-time part-payment sees the remainder → Mode of Payment required in Sale = Yes → party 1: Sale Bill 1,000 + MOP 300 → Receipt 500: bill Balance Amt. 700 → adjust 500 → Outstanding Balance 200 → party 2: same bill + MOP 300 → Receipt 800 → adjust 700 → Yes to Advance → Outstanding: bill 0, advance 100',
  { tag: ['@FE_OS_025', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_025', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const p1 = os.freshName('QA_Party_OS_025a');

  // 1. Sale bill 1,000 -> MOP Cash 300 -> Save
  const bill1 = await om.saleBillCash(app, p1, 1000, 300, { create: true });
  // 2. Receipt 500 -> Bill Adjustment: bill Balance Amt. 700 -> adjust 500 -> Save
  await os.receiptTo(app, p1, 500);
  const a = (await os.adjRows(app)).find((x) => x.ref === bill1);
  expect(a, 'the bill is offered').toBeTruthy();
  expect(a!.balance, 'Balance Amt. 700 (1,000 - 300 paid at billing)').toBe(700);
  await os.adjTick(app, bill1);
  expect((await os.adjFooter(app)).adjusted, 'adjusted 500').toBe(500);
  await os.adjSave(app);
  await os.saveReceipt(app);
  // 3. Outstanding of party 1
  const r1 = await os.outstanding(app, p1, 'FE_OS_025_p1');
  const row1 = r1.rows.find((x) => x.BillNo === bill1);
  expect(row1, 'bill of party 1 is outstanding').toBeTruthy();
  expect(row1!.Outstanding, 'Party 1: Balance 200').toBe(200);

  // 4. Second fresh party: same bill + MOP 300, receipt 800 -> adjust 700 -> Yes to Advance
  const p2 = os.freshName('QA_Party_OS_025b');
  const bill2 = await om.saleBillCash(app, p2, 1000, 300, { create: true });
  await os.receiptTo(app, p2, 800);
  await os.adjTick(app, bill2);
  expect((await os.adjFooter(app)).adjusted, 'the bill takes 700').toBe(700);
  const prompt = await os.adjSave(app, 'Yes');
  expect(prompt, 'prompt: 100 to Advance').toMatch(/100(\.00)?\s+Amount will be transfer+ed into Advance/i);
  await os.saveReceipt(app);
  // 5. Outstanding of party 2
  const r2 = await os.outstanding(app, p2, 'FE_OS_025_p2', { showAll: true });
  const row2 = r2.rows.find((x) => x.BillNo === bill2);
  expect(row2 ? row2.Outstanding : 0, 'Party 2: bill balance 0').toBe(0);
  expect(r2.rows.some((x) => x.Outstanding === -100), 'Party 2: advance 100').toBe(true);
  await os.home(app);
});
