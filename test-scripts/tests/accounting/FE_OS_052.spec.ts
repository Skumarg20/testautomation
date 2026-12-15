// FE_OS_052: Balance in the Bill Adjustment window equals the party outstanding   (P1, Integration; was TC_CACC_108)
// Expected: sum of Balance Amt. = report total
// Reviewer remark (sheet, sale return): the return is saved first, then opened and saved with Tab to adjust it (os.adjustReturn).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run: bills 1,000 and 500, credit note (sale return) 300 Agst bill 2,
// partial receipt 400 Agst bill 1.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Bill Adjustment balances equal the outstanding → new debtor → bills 1,000 + 500 → sale return 300 Agst bill 2 → receipt 400 Agst bill 1 → new Receipt → Bill Adjustment: sum of Balance Amt. → Esc → Outstanding Receivable party total → equal (800)',
  { tag: ['@FE_OS_052', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_052', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_052');
  const b1 = await os.saleBill(app, party, 1000, { create: true });
  const b2 = await os.saleBill(app, party, 500);
  const cn = await os.saleReturn(app, party, 300);
  await os.adjustReturn(app, cn, [b2]);
  await os.receipt(app, party, 400, [b1]);

  // 1. Receipt -> party -> amount -> Bill Adjustment: sum Balance Amt. (Esc without saving)
  await os.receiptTo(app, party, 1);
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  await app.screenshot('FE_OS_052_adjustment');
  const sum = rows.reduce((s, r) => s + r.balance, 0);
  await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)} sum ${sum}`);
  await os.leave(app);

  // 2. Outstanding of the party
  const r = await os.outstanding(app, party, 'FE_OS_052');
  expect(r.listed).toBe(true);
  expect(sum, 'sum of Balance Amt. = report total').toBe(os.num(r.balance));
  expect(sum, '1,500 - 300 - 400').toBe(800);
  await os.home(app);
});
