// FE_OS_081: A sale challan (not billed) and the outstanding report   (P3, Edge)
// Expected: the challan is saved; whether the challan amount is in the receivable is recorded (the report has an 'include challan'
//           flag in code; its control is not known)
// CONFLICT (sheet): sp_OutstandingReportDetails has an include-challan parameter, but no source says whether a challan counts as
// outstanding by default. TODO live: CONFLICT challan listed or not - lead decides; the include-challan control on the report.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run with one sale challan of 1,000 (no bill).
// TODO live: Sale Challan route / save (lib/outstandingReportSteps.ts saleChallan).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Sale challan and the outstanding → new debtor → Sale Challan 1,000 → Save → challan number given → Outstanding Receivable → record whether the challan is listed',
  { tag: ['@FE_OS_081', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_081', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_081');
  await rs.newLedger(app, party);

  // 1. Challan
  const no = await rs.saleChallan(app, party, 1000);
  expect(no, 'the challan is saved with a number').not.toBe('');

  // 2. Outstanding (CONFLICT: recorded)
  await rs.openReport(app, 'receivable');
  const listed = await rs.findParty(app, party);
  let rows: string[] = [];
  if (listed) {
    await rs.billWise(app, party);
    rows = rs.billRows(await rs.readGrid(app)).map((r) => `${r.BillNo} ${r['col:Outstanding']}`);
  }
  await app.screenshot('FE_OS_081');
  await app.note(`CONFLICT record: challan ${no}: party listed ${listed}; rows ${JSON.stringify(rows)}`);
  await rs.home(app);
});
