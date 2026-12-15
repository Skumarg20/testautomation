// FE_OS_053: Journal crediting a Bill-by-Bill party lists only that party's bills   (P2, Integration; was TC_CACC_147)
// Expected: only party A's pending bills, with correct balances
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; two NEW Bill-By-Bill debtors per run: A with bills 1,000 and 500, B with a bill of 700.
// Journal steps from the hand-written accounting/TC_CACC_147 (not run yet): TODO live. The journal is left unsaved (Esc).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Journal Bill Adjustment lists only the credited party bills → new debtors A (bills 1,000 + 500) and B (bill 700) → Journal → Cr A 100 → Bill Adjustment: only A bills, balances 1,000 and 500 → Esc',
  { tag: ['@FE_OS_053', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_053', createsData: true });
  await app.useCompany(os.COMPANY);
  const a = os.freshName('QA_Party_OS_053A');
  const b = os.freshName('QA_Party_OS_053B');
  const a1 = await os.saleBill(app, a, 1000, { create: true });
  const a2 = await os.saleBill(app, a, 500);
  const b1 = await os.saleBill(app, b, 700, { create: true });

  await rs.journalCrTo(app, a, 100);
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  await app.screenshot('FE_OS_053');
  await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)}`);
  expect(rows.map((r) => r.ref).sort(), "only A's bills").toEqual([a1, a2].sort());
  expect(rows.some((r) => r.ref === b1), "B's bill is not offered").toBe(false);
  expect(rows.find((r) => r.ref === a1)?.balance, 'balance of bill 1').toBe(1000);
  expect(rows.find((r) => r.ref === a2)?.balance, 'balance of bill 2').toBe(500);
  await os.leave(app);
});
