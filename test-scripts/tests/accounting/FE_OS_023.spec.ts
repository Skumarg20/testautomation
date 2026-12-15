// FE_OS_023: Deleting a bill with a Mode of Payment part-payment removes both the bill and its payment   (P2; was TC_ACC_113)
// Expected: no outstanding and no advance for the party; the 300 cash entry of the bill is gone
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0);
// Control Room 'Mode of Payment required in Sale' = Yes (put back after the test).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// Step 4 'Cash Book for today': the Cash/Bank Book screen has no known grid ids (see reports/TC_CACC_012), so the cash
// entry is checked on the Cash Account closing balance in the Ledger Master list (before bill / after bill / after delete).
// TODO live: open Cash/Bank Book (/partymaster/cashbankbook-report) for today and confirm the 300 line is gone; another
// user posting cash in QA GST Billing General during the run would move the Cash Account balance.
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Deleting a part-paid bill removes bill and payment → Mode of Payment required in Sale = Yes → new debtor → Sale Bill 1,000 → MOP Cash 300 → Cash Account +300 → Bill list → Delete → Yes → Outstanding: nothing for the party → Cash Account back (300 gone)',
  { tag: ['@FE_OS_023', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_023', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const party = os.freshName('QA_Party_OS_023');
  const cash0 = await om.ledgerBalance(app, 'Cash Account');

  // 1. Sale bill 1,000 -> MOP Cash 300 -> Save
  const bill = await om.saleBillCash(app, party, 1000, 300, { create: true });
  const cash1 = await om.ledgerBalance(app, 'Cash Account');
  const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);
  expect(signed(cash1) - signed(cash0), 'the bill put 300 into Cash').toBeCloseTo(300, 2);

  // 2. Bill list -> Delete -> Yes
  const said = await os.deleteBill(app, bill);
  expect(said, 'delete is not refused').not.toMatch(/Can't Delete|cannot be deleted|Adjustment Found/i);
  await os.saleBillList(app);
  expect(await os.inList(app, bill), 'the bill left the list').toBe(false);

  // 3. Outstanding: no outstanding and no advance
  const r = await os.outstanding(app, party, 'FE_OS_023', { showAll: true });
  expect(r.rows.filter((x) => x.BillNo === bill).length, 'no row for the deleted bill').toBe(0);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'no advance').toBe(0);
  expect(r.listed ? os.num(r.balance) : 0, 'party total 0').toBe(0);

  // 4. Cash: the 300 of the bill is gone
  const cash2 = await om.ledgerBalance(app, 'Cash Account');
  expect(signed(cash2), 'Cash Account is back to its value before the bill').toBeCloseTo(signed(cash0), 2);
});
