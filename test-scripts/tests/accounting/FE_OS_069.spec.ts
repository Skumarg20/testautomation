// FE_OS_069: Ageing of a bill dated today with default slabs   (P2, Edge)
// Expected: per code the bill is 0 days old and falls outside 1-30 (BETWEEN 1 AND 30), so the slab totals may be 0 while the party
//           balance is 1,000. Record whether the 1,000 appears in any slab (asserted soft: it must - money missing from ageing)
// CONFLICT (sheet): careportal shows a 'current' column; code defaults start at 1 -> possible missing money in ageing.
// TODO live: CONFLICT 'current' column vs slab from day 1 - lead decides.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (QA_Party_OS_N04_<run>).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Ageing of a bill dated today → new debtor → bill 1,000 today → Outstanding Receivable (Alt+O) → party → Enter → F4 Bill Date → OK → party balance 1,000; record in which slab (if any) the 1,000 is',
  { tag: ['@FE_OS_069', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_069', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_N04');

  // 1. Bill 1,000 today
  const bill = await os.saleBill(app, party, 1000, { create: true });

  // 2. Bill-wise view; 3. F4 -> Bill Date -> OK
  await rs.billWise(app, party);
  await rs.openAgeing(app);
  await rs.ageingBasis(app, 'Bill Date');
  await rs.ageingOk(app);
  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_069');
  const row = rs.billRows(g).find((r) => r.BillNo === bill);
  expect(row, 'bill listed').toBeTruthy();
  expect(os.num(row!['col:Outstanding']), 'party balance 1,000').toBe(1000);
  const slabs = rs.bucketHeads(g.heads);
  const inSlab = slabs.reduce((s, h) => s + os.num(row![h]), 0);
  await app.note(`RECORD: slabs ${JSON.stringify(slabs)}; the bill's amounts in them ${JSON.stringify(slabs.map((h) => [h, row![h]]))}; sum ${inSlab}`);
  expect.soft(inSlab, 'CONFLICT: the 1,000 appears in a slab (0 = money missing from ageing)').toBe(1000);
  await rs.home(app);
});
