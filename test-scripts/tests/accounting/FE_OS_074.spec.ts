// FE_OS_074: Changing the party of a saved bill moves its outstanding to the new party   (P1, Integration)
// Expected: A has no row; B has the bill with balance 1,000
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; two NEW Bill-By-Bill debtors per run (QA_Party_OS_N11A / N11B with a run suffix).
// TODO live: the 'type SURE' confirmation of a party change (its box and button) - lib/outstandingReportSteps.ts changeBillParty.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Party change moves the outstanding → new debtors A and B → Sale Bill 1,000 to A → Bill list → Edit → Space on party → B → type SURE → Save → Outstanding: A has no row, B has the bill at 1,000',
  { tag: ['@FE_OS_074', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_074', createsData: true });
  await app.useCompany(os.COMPANY);
  const a = os.freshName('QA_Party_OS_N11A');
  const b = os.freshName('QA_Party_OS_N11B');
  await rs.newLedger(app, b);

  // 1. Bill 1,000 to A
  const bill = await os.saleBill(app, a, 1000, { create: true });
  // 2. Edit -> party B -> SURE -> Save
  const ask = await rs.changeBillParty(app, bill, b);
  await app.note(`Party change prompt: ${ask || '(none)'}`);

  // 3. Outstanding of A and of B
  const ra = await os.outstanding(app, a, 'FE_OS_074_A');
  expect(ra.rows.some((x) => x.BillNo === bill), 'A has no row for the bill').toBe(false);
  const rb = await os.outstanding(app, b, 'FE_OS_074_B');
  expect(rb.rows.find((x) => x.BillNo === bill)?.Outstanding, 'B has the bill at 1,000').toBe(1000);
  await os.home(app);
});
