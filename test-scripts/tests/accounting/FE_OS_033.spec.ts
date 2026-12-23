// FE_OS_033: Adjust, un-adjust and re-adjust from the bill does not double the adjustment   (P1, Edge; was TC_ACC_106)
// Expected: bill balance 2,000 (5,000 - 1,000 - 2,000); no extra advance; report total = ledger closing 2,000 Dr
// Sheet note: known open bug - may fail.
// Reviewer remark of the sheet's bill-adjustment cases (FE_OS_027-029) applied: the bill's Bill Adjustment window opens
// when the saved bill is opened and saved with the Tab key.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// Party ledger (step 7): closing balance in the Ledger Master list (Alt+L), as reports/TC_CACC_012.
// TODO live: whether the bill's window lists the ALREADY adjusted return/advance ticked on the 2nd and 3rd open (the
// test unticks / ticks them by their row), and whether 'Can't Adjust, Already Adjusted Previously' blocks the window.
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Adjust, un-adjust and re-adjust from the bill → new debtor → Sale Bill 5,000 → Sale Return 1,000 unadjusted → Receipt 2,000 Advance → edit bill: adjust both → edit: un-adjust both → edit: adjust both again → Outstanding: bill 2,000, no advance → party ledger 2,000 Dr',
  { tag: ['@FE_OS_033', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_033', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_033');

  // 1. Sale bill 5,000
  const bill = await os.saleBill(app, party, 5000, { create: true });
  // 2. Sale Return 1,000 kept unadjusted; Receipt 2,000 Advance
  const cn = await os.saleReturn(app, party, 1000);
  await om.advanceReceipt(app, party, 2000);

  const credits = async (rows: Awaited<ReturnType<typeof om.openAdjustment>>) => {
    const ret = rows.find((x) => x.ref === cn);
    const adv = rows.find((x) => x.ref !== cn && /Cr/i.test(x.balanceText) && (x.balance === 2000 || x.adjusted === 2000));
    expect(ret, 'the return is offered').toBeTruthy();
    expect(adv, 'the 2,000 advance is offered').toBeTruthy();
    return [ret!.ref, adv!.ref];
  };

  // 3. Edit the bill -> Bill Adjustment: adjust both -> Save
  let refs = await credits(await om.openAdjustment(app, 'bill', bill));
  for (const ref of refs) await os.adjTick(app, ref);
  expect((await os.adjFooter(app)).adjusted, 'both adjusted (3,000)').toBe(3000);
  await os.adjSave(app, 'Yes');
  await os.home(app);

  // 4. Edit -> un-adjust both -> Save
  refs = await credits(await om.openAdjustment(app, 'bill', bill));
  // Live 14-Dec-2026: the bill opened again shows its adjusted return and advance as NOT selected (adjusted 0; the
  // 'Alert! 1000 Cr Adjusted in ..., 2000 Cr Adjusted in ...' on opening says they are adjusted). Un-adjusting is
  // therefore: unselect only what is shown selected, then save with nothing adjusted. Ticking them here would adjust
  // them a second time (the double adjustment this case looks for).
  const shownRows = await os.adjRows(app);
  await app.note('rows before the un-adjust: ' + JSON.stringify(shownRows));
  // Live 14-Dec-2026 (runs 5-7): rows show nothing selected while the footer says Adjusted Amount 3,000 (the saved
  // adjustment). The first tick makes the selection only that row (return -> 1,000, advance -> 2,000, both -> 3,000),
  // so un-adjusting both is: tick a row and untick it again (selection empty).
  const seen: string[] = [`start ${(await os.adjFooter(app)).adjusted}`];
  for (let k = 0; k < 2; k++) {
    await os.adjTick(app, refs[0]);
    seen.push(`tick ${refs[0]} -> ${(await os.adjFooter(app)).adjusted}`);
  }
  await app.note('un-adjust tries: ' + seen.join(', '));
  await app.screenshot('FE_OS_033_unadjust');
  await app.note('rows after the un-adjust: ' + JSON.stringify(await os.adjRows(app)));
  expect((await os.adjFooter(app)).adjusted, 'nothing adjusted').toBe(0);
  await os.adjSave(app, 'Yes');
  await os.home(app);

  // 5. Edit -> adjust both again -> Save
  refs = await credits(await om.openAdjustment(app, 'bill', bill));
  for (const ref of refs) await os.adjTick(app, ref);
  expect((await os.adjFooter(app)).adjusted, 'both adjusted again (3,000)').toBe(3000);
  await os.adjSave(app, 'Yes');
  await os.home(app);

  // 6. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_033');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is outstanding').toBeTruthy();
  expect(row!.Outstanding, 'bill balance 2,000').toBe(2000);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'no extra advance').toBe(0);
  expect(os.num(r.balance), 'report total 2,000').toBe(2000);

  // 7. Party ledger
  const led = await om.ledgerBalance(app, party);
  expect(os.num(led), 'ledger closing 2,000 = report total').toBe(os.num(r.balance));
  expect(led, 'ledger Dr').toContain('Dr');
});
