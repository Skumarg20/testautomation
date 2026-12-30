// TC_CCM_062: Report filters (date, ledger, group, centre) show only matching records   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_062 (7. Cost Centre Reports).
// Sheet: scenario "Verify report filters"; steps "Apply available date, ledger, group, or centre filters."; expected "The report displays records matching the selected filters."; manual status: Pass.
// Report screens read CostCentre/ReportSummary, ReportDetail (CostCentreController.cs); the totals on screen are compared
// with the same call for the whole financial year (the screen default), and the voucher of this run is found by its number.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,062 (Department Support 1,062, Zone North 1,062).
// Destructive: saves one payment of 1,062 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b5)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Report filters → payment 1,062: Support 1,062, North 1,062 → API with today / ledger / group / centre filters: every row matches each filter and the voucher is in → Group report with Cost Centre Group QA_CC_Zone, Cost Centre North and Ledger QA_CC_Salary_Expense → View → North shows, Department centres do not",
  { tag: ['@TC_CCM_062', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_062', createsData: true });
  test.setTimeout(15 * 60_000);
  let vno = 0;
  let ids: Record<string, number> = {};
  try {
    await test.step('Precondition: a voucher of today', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      vno = (await cc.payment(app, cc.LEDGER_MANUAL, 1062, [{ group: cc.DEPT, rows: [{ centre: 'Support', amount: 1062 }] }, { group: cc.ZONE, rows: [{ centre: 'North', amount: 1062 }] }])).voucherLinkid;
    });
    await test.step('1. Date, ledger and centre filters (report data)', async () => {
      const today = cc.ymd(0);
      const d = (await cc.apiDetail(app, { from: today, to: today, centre: ids['North'], ledger: ids[cc.LEDGER_MANUAL] })).Data!;
      await app.note(`detail today/North/ledger: ${d.Rows.length} rows`);
      expect(d.Rows.some((r) => r.VoucherLinkid === vno), 'the voucher matches the filters').toBe(true);
      expect(d.Rows.every((r) => r.CentreName === 'North' && r.LedgerLinkid === ids[cc.LEDGER_MANUAL] && String(r.EntryDate).startsWith(today)), 'every row matches centre, ledger and date').toBe(true);
      const other = (await cc.apiDetail(app, { from: today, to: today, centre: ids['North'], ledger: ids[cc.LEDGER_PRE] })).Data!;
      expect(other.Rows.some((r) => r.VoucherLinkid === vno), 'another ledger filter leaves it out').toBe(false);
      const s = (await cc.apiSummary(app, { from: today, to: today, group: ids[cc.ZONE] })).Data!;
      expect(s.Rows.every((r) => r.GroupLinkid === ids[cc.ZONE]), 'the group filter shows Zone rows only').toBe(true);
    });
    await test.step('2. The report screen with group, centre and ledger filters', async () => {
      await cc.openReport(app, 'group', 'url');
      await cc.reportPick(app, 'group', cc.ZONE);
      await cc.reportPick(app, 'centre', 'North');
      await cc.reportPick(app, 'ledger', cc.LEDGER_MANUAL);
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_062');
      await app.note(`screen: ${out.text.slice(0, 500)}`);
      expect(out.text, 'North is shown').toContain('North');
      for (const c of ['Support', 'R&D', 'East', 'West']) expect(out.text, `${c} (not matching) is not shown`).not.toContain(c);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
