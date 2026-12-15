// FE_OS_054: Accounting credit note Agst a sale bill reduces that bill   (P2, Integration; was TC_CACC_150)
// Expected: bill balance 600; ledger credit 400 (party closing 1,000 - 400 = 600 Dr)
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run; sale bill 1,000; credit note 400 Cr party / Dr an expense
// ledger ('Freight - Inward', seen in TC_CACC_147). Credit Note steps from the hand-written TC_CACC_150: TODO live.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Credit note Agst a bill reduces it → new debtor → sale bill 1,000 → Credit Note: Cr party 400 / Dr expense → Bill Adjustment Agst Ref → the bill → F10 → Save → Outstanding Receivable: bill balance 600 → ledger closing 600 Dr (credit 400)',
  { tag: ['@FE_OS_054', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_054', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_054');
  const bill = await os.saleBill(app, party, 1000, { create: true });

  await rs.creditNoteAgst(app, party, 400, bill, 'Freight - Inward');

  const r = await os.outstanding(app, party, 'FE_OS_054');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'bill listed').toBeTruthy();
  expect(row!.Adjustment, 'Adjusted 400').toBe(400);
  expect(row!.Outstanding, 'bill balance 600').toBe(600);
  const led = await rs.ledgerBalance(app, party);
  expect(os.num(led), 'ledger closing after the 400 credit').toBe(600);
  expect(led).toContain('Dr');
  await rs.home(app);
});
