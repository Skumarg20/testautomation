// TC_CCM_064: After editing an allocation the report shows the latest saved amounts   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_064 (7. Cost Centre Reports).
// Sheet: scenario "Verify report after voucher modification"; steps "Edit an allocation and reopen the relevant report."; expected "Report totals reflect the latest saved allocation."; manual status: Pass.
// Report screens read CostCentre/ReportSummary, ReportDetail (CostCentreController.cs); the totals on screen are compared
// with the same call for the whole financial year (the screen default), and the voucher of this run is found by its number.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,064 (Accounts 1,064 -> Accounts 464, Support 600).
// Destructive: saves and edits one payment of 1,064 (kept).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Report after modification → payment 1,064: Accounts 1,064 → Accounts and Support totals noted → reopen → F3 → Accounts 464, Support 600 → F10 → Accounts -600, Support +600 (API) → Cost Centre Report of Support lists the voucher with 600.00",
  { tag: ['@TC_CCM_064', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_064', createsData: true });
  test.setTimeout(15 * 60_000);
  let vno = 0;
  let ids: Record<string, number> = {};
  let b: Record<string, number> = {};
  try {
    await test.step('Precondition: a saved voucher (Accounts 1,064)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      vno = (await cc.payment(app, cc.LEDGER_MANUAL, 1064, [{ group: cc.DEPT, rows: [{ centre: 'Accounts', amount: 1064 }] }])).voucherLinkid;
      for (const r of (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT] })).Data!.Rows) b[r.CentreName] = r.Amount;
    });
    await test.step('1. Edit the allocation: Accounts 464, Support 600', async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, '1,064.00');
      await cc.modifyVoucher(app);
      await app.sleep(2);
      await cc.openAllocation(app, 0);
      await cc.allocTab(app, cc.DEPT);
      await cc.allocSetRow(app, 0, { amount: 464 });
      await cc.allocSetRow(app, 1, { centre: 'Support', amount: 600 });
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
      const s = await cc.savePayment(app);
      halt(app);
      expect(s.ok, `saved (${s.said})`).toBe(true);
    });
    await test.step('2. Expected: the report reflects the latest allocation', async () => {
      const a: Record<string, number> = {};
      for (const r of (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT] })).Data!.Rows) a[r.CentreName] = r.Amount;
      await app.note(`Accounts ${b['Accounts']} -> ${a['Accounts']}; Support ${b['Support'] ?? 0} -> ${a['Support']}`);
      expect(Math.round((a['Accounts'] - b['Accounts']) * 100) / 100, 'Accounts -600').toBe(-600);
      expect(Math.round((a['Support'] - (b['Support'] ?? 0)) * 100) / 100, 'Support +600').toBe(600);
      const no = (await cc.apiDetail(app, { from: cc.FY_FROM, to: cc.FY_TO, centre: ids['Support'] })).Data!.Rows.find((r) => r.VoucherLinkid === vno);
      expect(no?.Amount, 'the voucher is in the Support detail with 600').toBe(600);
      const shown = await cc.reportCentre(app, 'Support');
      halt(app);
      await app.screenshot('TC_CCM_064');
      expect(shown, `the Support report lists voucher ${no?.VoucherNo}`).toContain(String(no?.VoucherNo));
      expect(shown, '600.00 is shown').toContain('600.00');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
