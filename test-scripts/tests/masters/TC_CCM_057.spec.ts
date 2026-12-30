// TC_CCM_057: Cost Centre Group report shows the allocation totals of the selected group   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_057 (7. Cost Centre Reports).
// Sheet: scenario "Open Cost Centre Group report"; steps "Navigate to the relevant reporting section and select a group."; expected "The report displays allocation totals for the selected group."; manual status: Pass.
// Report screens read CostCentre/ReportSummary, ReportDetail (CostCentreController.cs); the totals on screen are compared
// with the same call for the whole financial year (the screen default), and the voucher of this run is found by its number.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 20,00,000 with the Department key-data split.
// Destructive: saves one payment of 20,00,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b5)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Group report → payment 20,00,000 with the Department split → menu: Management Report / Cost Centre Group Report → Cost Centre Group = QA_CC_Department → View → the group total and every centre amount match the saved allocations (API)",
  { tag: ['@TC_CCM_057', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_057', createsData: true });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('Precondition: a voucher allocated to the Department group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.payment(app, cc.LEDGER_MANUAL, cc.AMOUNT, [{ group: cc.DEPT, rows: cc.DEPT_ROWS }]);
    });
    await test.step('1. Open the Cost Centre Group report from the menu and select the group', async () => {
      await cc.openReport(app, 'group');
      await cc.reportPick(app, 'group', cc.DEPT);
    });
    await test.step('2. Expected: the allocation totals of the group are displayed', async () => {
      const out = await cc.reportView(app);
      const ids = await cc.ensureKeyData(app, false);
      const sum = (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT] })).Data!;
      const g = sum.Groups.find((x) => x.GroupLinkid === ids[cc.DEPT]);
      halt(app);
      await app.screenshot('TC_CCM_057');
      await app.note(`screen: ${out.text.slice(0, 600)}`);
      await app.note(`api: ${JSON.stringify(g)}; rows ${JSON.stringify(sum.Rows.map((r) => [r.CentreName, r.Amount]))}`);
      expect(g?.Allocated, 'the group has allocations').toBeGreaterThanOrEqual(cc.AMOUNT);
      expect(out.text, 'the group is shown').toContain(cc.DEPT);
      expect(out.text, `the group total ${cc.inr(g!.Allocated)} is shown`).toContain(cc.inr(g!.Allocated));
      for (const r of sum.Rows.filter((x) => x.GroupLinkid === ids[cc.DEPT])) {
        expect(out.text, `${r.CentreName} ${cc.inr(r.Amount)} is shown`).toContain(cc.inr(r.Amount));
      }
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
