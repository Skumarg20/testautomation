// FE_OS_029: Adjusting more than the bill balance is refused   (P1, Negative; was TC_ACC_143)
// Expected: 'The entered amount cannot exceed the bill value 400' and the old value is put back; after 400: bill balance 0, advance 100
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale bill is created. The bill is saved
// first; then it is opened again and saved with the Tab key, which opens Bill Adjustment.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Adjusting more than the bill balance is refused → new debtor → Receipt 500 as Advance → Sale Bill 400 saved → open → Tab save → Agst Ref → select the advance → Adjusted Amt. 600 → Enter → "The entered amount cannot exceed the bill value 400", old value back → 400 → F10 → Outstanding: bill 0, advance 100',
  { tag: ['@FE_OS_029', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_029', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_029');
  await om.newParty(app, party);

  // 1. Advance 500 -> Save
  await om.advanceReceipt(app, party, 500);

  // 2. Sale Bill 400 -> (remark) open, Tab save -> Agst Ref -> select the row -> 600 in Adjusted Amt. -> Enter
  const bill = await os.saleBill(app, party, 400);
  const rows = await om.openAdjustment(app, 'bill', bill);
  const adv = om.advanceRow(rows, 500);
  expect(adv, 'the 500 Cr advance is offered').toBeTruthy();
  await os.adjTick(app, adv!.ref);
  const before = (await os.adjRows(app)).find((x) => x.ref === adv!.ref)!.adjusted;
  const said = await os.adjType(app, adv!.ref, 600);
  await app.screenshot('FE_OS_029_refused');
  await app.note('After 600: ' + said);
  // Live 14-Dec-2026: MargBooks refuses with "The Entered Amount Cannot Exceed The Bill Value 500" for this 400 bill
  // (500 = the advance). The refusal is checked; the sheet's number 400 softly (a failure there is the app).
  expect(said.toLowerCase(), 'refusal message').toContain('the entered amount cannot exceed the bill value');
  expect.soft(said.toLowerCase(), 'refusal names the bill value 400').toContain('the entered amount cannot exceed the bill value 400');
  const after = (await os.adjRows(app)).find((x) => x.ref === adv!.ref)!.adjusted;
  expect(after, 'the old value is put back').toBe(before);

  // 3. Type 400 -> F10 -> Save
  await os.adjType(app, adv!.ref, 400);
  expect((await os.adjFooter(app)).adjusted, 'adjusted 400').toBe(400);
  await os.adjSave(app);
  await os.home(app);

  // 4. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_029');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill balance 0').toBe(0);
  expect(r.rows.some((x) => x.Outstanding === -100), 'advance 100').toBe(true);
  await os.home(app);
});
