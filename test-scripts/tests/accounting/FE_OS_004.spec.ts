// FE_OS_004: Deleting an unadjusted sale bill removes its outstanding row   (P1; was TC_ACC_072)
// Expected: delete succeeds; the bill row is gone and the party shows no outstanding (party not listed / total 0)
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Delete unadjusted sale bill removes its outstanding → new debtor → Sale Bill 1,000 → Outstanding shows the row → Bill list → three dots → Delete → Yes → Outstanding: no row, party not listed',
  { tag: ['@FE_OS_004', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_004', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_004');

  // 1. Sale bill 1,000
  const bill = await os.saleBill(app, party, 1000, { create: true });
  // 2. Outstanding: row present
  let r = await os.outstanding(app, party, 'FE_OS_004_before');
  expect(r.rows.map((x) => x.BillNo), 'the bill is outstanding').toContain(bill);

  // 3. Sale > Bill list -> three dots -> Delete -> Yes
  const said = await os.deleteBill(app, bill);
  expect(said, 'delete is not refused').not.toMatch(/Can't Delete|Adjustment/i);
  await os.saleBillList(app);
  expect(await os.inList(app, bill), 'the bill left the list').toBe(false);

  // 4. Outstanding: bill row gone, party has nothing outstanding
  r = await os.outstanding(app, party, 'FE_OS_004_after');
  expect(r.rows.filter((x) => x.BillNo === bill).length, 'no row for the deleted bill').toBe(0);
  expect(r.listed ? os.num(r.balance) : 0, 'party not listed / total 0').toBe(0);
  await os.home(app);
});
