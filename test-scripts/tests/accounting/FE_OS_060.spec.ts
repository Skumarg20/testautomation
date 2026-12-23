// FE_OS_060: Excel / PDF export of the outstanding report matches the screen (rows, totals, Dr/Cr side)   (P2, Functional; was TC_UTIL_085, absorbs TC_CACC_052/053, TC_UTIL_086)
// Expected: files download without 'Bad Request'; row count and totals equal the screen; the advance shows on the same side as on
//           screen; no Cash, CGST or SGST rows. (Grand total = Sundry Debtors on the company with most parties: see FE_OS_050.)
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run with bills 1,000 and 500 and an advance receipt of 300 (no
// bill selected -> 'Amount will be transfered into Advance' Yes, as FE_OS_010). The export of THIS party's bill-wise view is
// compared (rows owned by the test). Excel / PDF are read with Python (openpyxl / pypdf). TODO live: export icon titles.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Outstanding export matches the screen → new debtor, bills 1,000 + 500, advance 300 → Outstanding Receivable bill-wise → Excel and PDF → no Bad Request, same rows, same total, advance on the same side, no Cash / CGST / SGST rows',
  { tag: ['@FE_OS_060', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_060', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_060');
  const b1 = await os.saleBill(app, party, 1000, { create: true });
  const b2 = await os.saleBill(app, party, 500);
  await os.receipt(app, party, 300, []);

  // 1. Bill-wise view (all its rows; the grid is read scrolled to the right)
  await rs.billWise(app, party);
  const g = await rs.readGrid(app);
  const rows = rs.billRows(g);
  const total = rs.totalRow(g);
  await app.screenshot('FE_OS_060_screen');
  await app.note(`Screen rows: ${JSON.stringify(rows.map((r) => [r.BillNo, r['col:Outstanding']]))}; total ${JSON.stringify(total)}`);
  const adv = rows.find((r) => r.BillNo !== b1 && r.BillNo !== b2);
  expect(adv, 'the advance row is on the screen').toBeTruthy();
  const advSide = /cr/i.test(adv!['col:Outstanding']) || os.num(adv!['col:Outstanding']) < 0 ? 'Cr' : 'Dr';

  // 2-3. Excel, PDF: compare rows, total, advance side
  const toasts = os.watchToasts(app);
  for (const kind of ['Excel', 'PDF'] as const) {
    const f = await rs.exportReport(app, kind);
    const txt = rs.fileText(f);
    await app.note(`${kind} export ${f}: ${txt.slice(0, 600)}`);
    for (const r of rows) expect(txt, `${kind} has bill ${r.BillNo}`).toContain(r.BillNo);
    const lines = txt.split('\n').filter((l) => rows.some((r) => l.includes(r.BillNo)));
    expect(lines.length, `${kind}: same row count as the screen`).toBe(rows.length);
    if (total) expect(txt.replace(/,/g, ''), `${kind}: same total`).toContain(String(Math.abs(os.num(total['col:Outstanding']))));
    const advLine = lines.find((l) => l.includes(adv!.BillNo)) || '';
    const fileSide = /cr/i.test(advLine) || /-\s*300/.test(advLine.replace(/,/g, '')) ? 'Cr' : 'Dr';
    expect(fileSide, `${kind}: advance on the same side as on screen`).toBe(advSide);
    expect(txt, `${kind}: no Cash / CGST / SGST rows`).not.toMatch(/^\s*(cash|cgst|sgst)\b/im);
  }
  expect(await toasts(), 'no Bad Request').not.toMatch(/bad request/i);
  await rs.home(app);
});
