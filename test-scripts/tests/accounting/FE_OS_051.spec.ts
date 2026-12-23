// FE_OS_051: On Account party: no Bill Adjustment window, and drilling from the all-party list warns   (P2, Edge; was TC_CACC_051)
// Expected: no Bill Adjustment for On Account; drilling on the party shows the Ledger Balancing warning (AlertMsg.LedgerBalancing)
//           instead of a bill-wise view
// CONFLICT (sheet): accounts.yaml treats BalancingMethod 1 and 2 both as Bill By Bill, but the drill navigates only for 1; a method-2
// party may also get the warning. TODO live: CONFLICT method 2; the LedgerBalancing text is not in the KB (any warning is accepted).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW ledger per run (Sundry Debtors, Balancing Method On Account) - the sheet's QA_Party_OnAcc
// with a run suffix; two sales (1,000 and 500) and one receipt (400).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('On Account party has no bill-wise drill → new On Account debtor → sales 1,000 + 500 → Receipt 400: no Bill Adjustment window → Save → Outstanding Receivable (all parties) → double-click the party → Ledger Balancing warning, no bill-wise view',
  { tag: ['@FE_OS_051', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_051', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OnAcc');
  await rs.saleBillOn(app, party, 1000, 0, { create: { onAccount: true } });
  await rs.saleBillOn(app, party, 500, 0);

  // 1. Receipt: no Bill Adjustment window
  const adj = await rs.receiptNoAdjust(app, party, 400);
  expect(adj, 'no Bill Adjustment window for an On Account party').toBe(false);

  // 2. Outstanding Receivable, all parties -> double-click the party
  await rs.openReport(app, 'receivable');
  expect(await rs.findParty(app, party), 'party listed').toBe(true);
  const toasts = os.watchToasts(app);
  await app.dblclick(`xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="${party}"]`, { note: `Double-click ${party}` });
  await app.sleep(3);
  const said = `${await toasts()} ${await rs.modalText(app)}`.trim();
  await app.screenshot('FE_OS_051');
  await app.note(`Drill on the On Account party: ${said || '(nothing shown)'}`);
  expect(said, 'a Ledger Balancing warning is shown').not.toBe('');
  expect(await os.seen(app, 'Due Date'), 'no bill-wise view').toBe(false);
  await rs.home(app);
});
