// FE_OS_080: Party name with an apostrophe and ampersand in search and export   (P3, Edge)
// Expected: the party is found by "O'Neil"; its row and the export show the full name and the 1,000
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run named "QA_Party_O'Neil & Co_<run>" with one bill of 1,000.
// TODO live: the ledger name box accepts ' and &; export icon titles; how & is written in the Excel / PDF text.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test("Special characters in the party name → new debtor QA_Party_O'Neil & Co → bill 1,000 → Outstanding Receivable → search O'Neil → party found with 1,000 → Excel and PDF export show the full name and 1,000",
  { tag: ['@FE_OS_080', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_080', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName("QA_Party_O'Neil & Co");
  await os.saleBill(app, party, 1000, { create: true });

  // 1. Search by "O'Neil"
  await rs.openReport(app, 'receivable');
  await app.fill('input#SearchBox >> visible=true', "O'Neil", { note: "Search O'Neil" });
  await app.sleep(2.5);
  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_080_search');
  const row = g.rows.find((r) => r['col:LedgerName'] === party);
  expect(row, 'the party is found by the apostrophe search').toBeTruthy();
  expect(await rs.listBalance(app, party), 'its balance').toMatch(/1,?000/);

  // 2. Export (bill-wise view of the party)
  await rs.billWise(app, party);
  for (const kind of ['Excel', 'PDF'] as const) {
    const txt = rs.fileText(await rs.exportReport(app, kind));
    await app.note(`${kind}: ${txt.slice(0, 300)}`);
    expect(txt.replace(/&amp;/g, '&'), `${kind} shows the full name`).toContain(party);
    expect(txt.replace(/,/g, ''), `${kind} shows 1,000`).toMatch(/1000/);
  }
  await rs.home(app);
});
