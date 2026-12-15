// FE_OS_049: Party total in Outstanding Receivable equals the party ledger closing balance   (P1, Integration; was TC_CACC_050)
// Expected: outstanding total = ledger closing (Dr)
// Reviewer remark (sheet, sale return): the Bill Adjustment window does not open while the return is created; the return is
// saved first, then opened and saved with Tab (os.adjustReturn).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run: bills 1,000 and 500, receipt 400 Agst bill 1, sale return
// (credit note) 300 adjusted Agst bill 2 -> 800 Dr expected on both sides.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Outstanding total equals ledger closing → new debtor → bills 1,000 + 500 → receipt 400 Agst bill 1 → sale return 300 Agst bill 2 → Outstanding Receivable (Alt+O) party total → ledger closing of the party → both 800 Dr',
  { tag: ['@FE_OS_049', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_049', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_049');
  const b1 = await os.saleBill(app, party, 1000, { create: true });
  const b2 = await os.saleBill(app, party, 500);
  await os.receipt(app, party, 400, [b1]);
  const cn = await os.saleReturn(app, party, 300);
  await os.adjustReturn(app, cn, [b2]);

  // 1. Outstanding: party total
  const r = await os.outstanding(app, party, 'FE_OS_049_os');
  expect(r.listed, 'party listed').toBe(true);
  const osTotal = os.num(r.balance);
  // 2. Ledger closing of the party
  const led = await rs.ledgerBalance(app, party);
  await app.screenshot('FE_OS_049_ledger');
  await app.note(`Outstanding ${r.balance} / ledger ${led}`);
  expect(osTotal, 'outstanding total = ledger closing').toBe(os.num(led));
  expect(osTotal, '1,500 - 400 - 300').toBe(800);
  expect(led, 'ledger closing is Dr').toContain('Dr');
  expect(r.balance, 'outstanding is Dr').toContain('Dr');
  await rs.home(app);
});
