// FE_OS_075: Cancelling a sale bill removes it from outstanding   (P2, Functional)
// Expected: the bill is shown Cancelled in the list; no outstanding row
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (QA_Party_OS_N12_<run>).
// TODO live: the row menu entry 'Cancel' and its reason window (lib/outstandingReportSteps.ts cancelBill).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Cancelled bill leaves the outstanding → new debtor → Sale Bill 1,000 → Bill list → three dots → Cancel → reason → Yes → list shows Cancelled → Outstanding: no row',
  { tag: ['@FE_OS_075', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_075', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_N12');

  // 1. Bill 1,000
  const bill = await os.saleBill(app, party, 1000, { create: true });
  // 2. Cancel it
  const said = await rs.cancelBill(app, bill, 'QA test cancel');
  await app.note(`Cancel: ${said || '(no message)'}`);
  await os.saleBillList(app);
  const text = await rs.listRowText(app, bill);
  await app.screenshot('FE_OS_075_list');
  expect(text, 'the bill is shown Cancelled in the list').toMatch(/cancel/i);

  // 3. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_075');
  expect(r.rows.some((x) => x.BillNo === bill), 'no outstanding row').toBe(false);
  await os.home(app);
});
