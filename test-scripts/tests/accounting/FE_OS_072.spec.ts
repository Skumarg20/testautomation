// FE_OS_072: Bill-wise opening balance rows appear in outstanding and can be adjusted by a receipt   (P1, Integration)
// Expected: before: OB-1 1,000 and OB-2 500, total 1,500. After the receipt: OB-1 not listed, OB-2 500
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill party per run with opening 1,500 Dr split into OB-1 1,000 and OB-2 500;
// receipt 1,000 Agst OB-1 (Adjusted Amt. 1,000).
// TODO live: the bill-wise Opening Balance window of Create Ledger (lib/outstandingReportSteps.ts openingBalance).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Opening bills are outstanding and adjustable → new Bill-By-Bill party, opening 1,500 Dr = OB-1 1,000 + OB-2 500 → Outstanding: OB-1 1,000, OB-2 500, total 1,500 → Receipt 1,000 Agst OB-1 → Outstanding: OB-1 gone, OB-2 500',
  { tag: ['@FE_OS_072', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_072', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_072');

  // 1. Ledger with the bill-wise opening
  // Live 22-Dec-2026 (login 2, run 1): rs.newLedger's opening window steps looked for a 'Bill No' header text, but the
  // bill-wise Opening Balance window has no header texts (seen live 17-Dec-2026 by FE_OS_070). The FE_OS_070 steps are used:
  // Enter on the Dr/Cr box opens the window, cells by col-id (dDate, BillNo, BillValue).
  await rs.newLedgerWithOpening(app, party, { amount: 1500, bills: [{ no: 'OB-1', amount: 1000 }, { no: 'OB-2', amount: 500 }] });

  // 2. Outstanding before
  let r = await os.outstanding(app, party, 'FE_OS_072_before');
  expect(r.rows.find((x) => x.BillNo === 'OB-1')?.Outstanding, 'OB-1 1,000').toBe(1000);
  expect(r.rows.find((x) => x.BillNo === 'OB-2')?.Outstanding, 'OB-2 500').toBe(500);
  expect(os.num(r.balance), 'total 1,500').toBe(1500);

  // 3. Receipt 1,000 Agst OB-1
  await os.receiptTo(app, party, 1000);
  await os.adjRefType(app, 'Agst Ref');
  await os.adjTick(app, 'OB-1');
  expect((await os.adjFooter(app)).adjusted, 'Adjusted 1,000').toBe(1000);
  await os.adjSave(app);
  await os.saveReceipt(app);

  // 4. Outstanding after
  r = await os.outstanding(app, party, 'FE_OS_072_after');
  expect(r.rows.some((x) => x.BillNo === 'OB-1'), 'OB-1 not listed').toBe(false);
  expect(r.rows.find((x) => x.BillNo === 'OB-2')?.Outstanding, 'OB-2 500').toBe(500);
  await os.home(app);
});
