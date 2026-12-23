// TC_CACC_237: Custom ageing slabs (1-15, 16-45, 46-999) regroup the report   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_CACC_237_<time> with three credit bills
// (QA_Item_Exempt, 0% GST): 1,000 dated today - 15, 500 dated today - 16 and 300 dated today - 50. Party outstanding = 1,800.
// Data notes: company QA GST Billing General (os.COMPANY). 'Sale BackDate Billing' = Yes via ensureSetting (put back by
// the fixture). Steps of the same check in accounting/FE_OS_047 (rs.saleBillOn, billWise, F4 Ageing popup, ageingSet).
// QUESTION: the popup starts with 5 rows; how the extra rows are cleared (Delete on the row, as FE_OS_047 assumes) is not seen live.
// Destructive: creates a party and three back-dated sale bills in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Custom ageing slabs (1-15, 16-45, 46-999) regroup the report',
  { tag: ['@TC_CACC_237', '@p3', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_237', createsData: true });
  const party = os.freshName('QA_Party_CACC_237');
  const bills = { d15: '', d16: '', d50: '' };

  await test.step('Precondition: QA_Party_Debtor has bills exactly 15 days old, 16 days old and about 50 days old', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Sale BackDate Billing = Yes');
    bills.d15 = await rs.saleBillOn(app, party, 1000, 15, { create: true });
    bills.d16 = await rs.saleBillOn(app, party, 500, 16);
    bills.d50 = await rs.saleBillOn(app, party, 300, 50);
  });

  await test.step('1. Open Report > Combined Report > Accounts tab > Outstanding Report > Receivable > Ledger Wise, tick QA_Party_Debtor, Enter.', async () => {
    await rs.billWise(app, party);
  });

  await test.step("2. Click 'Ageing Analysis'.", async () => {
    await rs.openAgeing(app);
  });

  await test.step('3. Edit the slabs to 1-15, 16-45, 46-999 (clear the extra rows).', async () => {
    for (const r of [4, 3]) {
      await app.click(`xpath=(//ngb-modal-window)[last()]//div[@row-index="${r}"]//div[@col-id="FromValue"]`, { insideModal: true, note: `Slab row ${r + 1}` });
      await app.press('Delete', { note: 'Clear the extra slab row (QUESTION: how a row is removed)' });
      await app.sleep(1);
    }
    await rs.ageingSet(app, [[1, 15], [16, 45], [46, 999]]);
    const slabs = await rs.ageingSlabs(app);
    expect(slabs.map((s) => `${s.from}-${s.to}`), 'the slabs typed').toEqual(['1-15', '16-45', '46-999']);
  });

  await test.step("4. Keep 'Bill Date' and click Ok.", async () => {
    expect(await rs.ageingBasisShown(app), "'Bill Date' is kept").toMatch(/Bill Date/i);
    const ok = await rs.ageingOk(app);
    expect(ok.alerts, 'no validation alert').toEqual([]);
  });

  await test.step('5. Look at the column headers and where each bill falls.', async () => {
    const g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_237');
    await app.note(`Ageing columns: ${JSON.stringify(g.heads)}`);
    const h15 = rs.bucketHead(g.heads, 1, 15);
    const h45 = rs.bucketHead(g.heads, 16, 45);
    const h999 = rs.bucketHead(g.heads, 46, 999);
    const hOpen = rs.bucketHead(g.heads, 1000, null);
    expect([h15, h45, h999].every(Boolean), 'columns follow the typed slabs 1-15, 16-45, 46-999').toBe(true);
    expect(hOpen, 'plus the open-ended last bucket the popup adds from 1000').toBeTruthy();
    const slabCols = [...new Set([...rs.bucketHeads(g.heads), hOpen!])].filter(Boolean);
    expect(slabCols.filter((h) => h !== hOpen).sort(), 'no other slab columns (the extra rows are cleared)').toEqual([h15!, h45!, h999!].sort());
    const rows = rs.billRows(g);
    const at = (no: string) => rows.find((r) => r.BillNo === no)!;
    expect(rows.map((r) => r.BillNo).sort(), 'the three bills are listed').toEqual([bills.d15, bills.d16, bills.d50].sort());
    expect(rs.bucketsWithAmount(at(bills.d15), g.heads), '15-day bill in 1-15').toEqual([h15]);
    expect(rs.bucketsWithAmount(at(bills.d16), g.heads), '16-day bill in 16-45').toEqual([h45]);
    expect(rs.bucketsWithAmount(at(bills.d50), g.heads), '50-day bill in 46-999').toEqual([h999]);
    const sum = rows.reduce((s, r) => s + slabCols.reduce((t, h) => t + os.num(r[h]), 0), 0);
    expect(sum, 'sum of all columns = party outstanding (1,000 + 500 + 300)').toBe(1800);
  });

  await rs.home(app);
});
