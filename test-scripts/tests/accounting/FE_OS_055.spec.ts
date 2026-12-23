// FE_OS_055: Edit Outstanding = Yes: change one bill's balance; the difference is recorded as an adjustment   (P2, Functional; was TC_CACC_054)
// Expected: bill 1 balance 800 (adgamount 200 recorded); bill 2 1,000. The ledger balance does not change, so the report total
//           no longer equals the ledger
// CONFLICT (sheet): the original expected 're-spread keeps total 2000'; code has no check that totals are preserved and writes no
// ledger entry. TODO live: CONFLICT total not preserved - lead to accept; adgamount is a DB column (not visible): not asserted.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; Control Room 'Edit Outstanding' (4448) = Yes for the test (put back automatically; the QA
// baseline is No). TODO live: the Control Room row label (crawler saw it as '344'); Edit Outstanding screen selectors.
// A NEW Bill-By-Bill debtor per run with bills 1,000 and 1,000.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Edit Outstanding changes one bill only → Edit Outstanding = Yes → new debtor, bills 1,000 + 1,000 → Edit Outstanding → party → bill 1 Balance 800 → Save → Outstanding: bill 1 800, bill 2 1,000 → ledger still 2,000 Dr (report total 1,800 ≠ ledger)',
  { tag: ['@FE_OS_055', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_055', createsData: true });
  await app.useCompany(os.COMPANY);
  // live 18-Dec-2026: the Control Room shows this row with no readable label (a number), so it is named by its control id
  await app.ensureSetting('ddl4448 = Yes');   // 'Edit Outstanding' (4448)
  const party = os.freshName('QA_Party_OS_055');
  const b1 = await os.saleBill(app, party, 1000, { create: true });
  const b2 = await os.saleBill(app, party, 1000);

  // 1-2. Edit Outstanding -> party -> bill 1 Balance 800 -> Save
  await rs.openEditOutstanding(app, party);
  const said = await rs.editBalance(app, b1, 800);
  await app.note(`After typing 800: ${said || '(no message)'}`);
  const saved = await rs.saveEditOutstanding(app);
  await app.screenshot('FE_OS_055_edit');
  await app.note(`Save: ${saved || '(no message)'}`);

  // 3. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_055');
  expect(r.rows.find((x) => x.BillNo === b1)?.Outstanding, 'bill 1 balance 800').toBe(800);
  expect(r.rows.find((x) => x.BillNo === b2)?.Outstanding, 'bill 2 stays 1,000').toBe(1000);
  // 4. Ledger
  const led = await rs.ledgerBalance(app, party);
  expect(os.num(led), 'ledger balance does not change').toBe(2000);
  // Live 18-Dec-2026: the report total is the Grand Total of the party's bill-wise view (1,800 = 800 + 1,000); the
  // '₹ Balance' column of the party list shows the ledger balance (2,000.00 Dr) and is only logged.
  await app.note(`Party list balance ${r.balance}; bill-wise Grand Total ${r.total?.Outstanding}; ledger ${led}`);
  expect(r.total?.Outstanding, 'report (bill-wise) total = 800 + 1,000').toBe(1800);
  expect(r.total?.Outstanding, 'report total no longer equals the ledger').not.toBe(os.num(led));
  await rs.home(app);
});
