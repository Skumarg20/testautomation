// FE_OS_047: Custom ageing slabs regroup the report; boundaries inclusive   (P3, Edge; was TC_CACC_237)
// Expected: the 15-day bill is in 1-15, the 16-day bill in 16-45 (BETWEEN is inclusive); the last open bucket is 1000+
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run; bills of 1,000 (15 days old) and 500 (16 days old);
// Sale BackDate Billing = Yes (put back after).
// TODO live: the popup starts with 5 rows; how rows 4-5 are removed (Delete key on the row is assumed) is not known.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Custom ageing slabs are inclusive → new debtor → bills 15 and 16 days old → Outstanding Receivable (Alt+O) → party → Enter → F4 → slabs 1-15, 16-45, 46-999 → OK → 15-day bill in 1-15, 16-day bill in 16-45, open bucket 1000+',
  { tag: ['@FE_OS_047', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_047', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Sale BackDate Billing = Yes');
  const party = os.freshName('QA_Party_OS_047');
  const b15 = await rs.saleBillOn(app, party, 1000, 15, { create: true });
  const b16 = await rs.saleBillOn(app, party, 500, 16);

  await rs.billWise(app, party);
  await rs.openAgeing(app);
  // rows 5 and 4 removed first (TODO live), then 1-15, 16-45, 46-999
  for (const r of [4, 3]) {
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@row-index="${r}"]//div[@col-id="FromValue"]`, { insideModal: true, note: `Slab row ${r + 1}` });
    await app.press('Delete', { note: 'Remove the slab row (TODO live)' });
    await app.sleep(1);
  }
  await rs.ageingSet(app, [[1, 15], [16, 45], [46, 999]]);
  const slabs = await rs.ageingSlabs(app);
  expect(slabs.map((s) => `${s.from}-${s.to}`), 'slabs typed').toEqual(['1-15', '16-45', '46-999']);
  const ok = await rs.ageingOk(app);
  expect(ok.alerts, 'no validation alert').toEqual([]);

  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_047');
  const rows = rs.billRows(g);
  expect(rs.bucketsWithAmount(rows.find((r) => r.BillNo === b15)!, g.heads), '15-day bill').toEqual([rs.bucketHead(g.heads, 1, 15)]);
  expect(rs.bucketsWithAmount(rows.find((r) => r.BillNo === b16)!, g.heads), '16-day bill').toEqual([rs.bucketHead(g.heads, 16, 45)]);
  expect(rs.bucketHead(g.heads, 1000, null), 'open last bucket 1000+').toBeTruthy();
  await rs.home(app);
});
