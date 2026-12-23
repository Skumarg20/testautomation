// FE_OS_082: Edit Outstanding refuses a balance above the adjustable amount   (P2, Negative)
// Expected: 'Amount not more then Adjustable Amount' (app spelling); the value is not taken
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Review: TestCases (4).xlsx (17-Dec-2026, Status BY SANYOG "Verified with remark"), Remark "Not Valid". Applied: the case is
// retired - the test is skipped with that reason (as the reviewer's Not Valid cases FE_OS_036-038, which have no script).
// The body is kept unchanged for reference; it is not run.
// Company QA GST Billing General; Control Room 'Edit Outstanding' (4448) = Yes for the test (put back automatically).
// A NEW Bill-By-Bill debtor per run: bill 1,000, receipt 400 Agst it (adjustable 600). TODO live: the Edit Outstanding screen and
// the Control Room row label (crawler saw '344'); whether 'adjustable' means 600 (balance) or 0 (after the receipt) - noted.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Edit Outstanding above the adjustable amount → Edit Outstanding = Yes → new debtor, bill 1,000, receipt 400 Agst it → Edit Outstanding → bill Balance 700 → "Amount not more then Adjustable Amount" → value not taken',
  { tag: ['@FE_OS_082', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  test.skip(true, 'Retired: manual QA review (TestCases (4).xlsx, 17-Dec-2026) marked FE_OS_082 "Not Valid"');
  app.meta({ id: 'FE_OS_082', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Edit Outstanding = Yes');
  const party = os.freshName('QA_Party_OS_082');
  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 400, [bill]);

  await rs.openEditOutstanding(app, party);
  const said = await rs.editBalance(app, bill, 700);
  await app.screenshot('FE_OS_082');
  await app.note(`Message: ${said || '(none)'}`);
  expect(said, 'refused with the adjustable-amount message').toMatch(/Amount not\s+more then Adjustable Amount/i);
  expect(await rs.editBalanceShown(app, bill), 'the 700 is not taken').not.toBe(700);
  await os.leave(app);
});
