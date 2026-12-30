// TC_CCM_075: A deleted voucher drops out of the Cost Centre reports and balances   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_075 (9. Negative, Security, and Data Integrity Testing).
// Sheet: scenario "Verify cancelled voucher"; steps "Cancel or delete a voucher with allocations, where permitted."; expected "Its allocations are excluded from active reports and balances according to cancellation rules."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,075 (Accounts 1,075), deleted by the script.
// Destructive: saves one payment of 1,075 and deletes it.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Deleted voucher → payment 1,075: Accounts 1,075 → in the Accounts report (API) and TB → open it from the list → Delete → Yes → gone from the Accounts report, the Accounts total and the Trial Balance are back to before",
  { tag: ['@TC_CCM_075', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_075', createsData: true });
  test.setTimeout(15 * 60_000);
  let vno = 0;
  let ids: Record<string, number> = {};
  let b = { acc: 0, tb: 0 };
  const accTotal = async () => (await cc.apiSummary(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT] })).Data!.Rows.find((r) => r.CentreName === 'Accounts')?.Amount ?? 0;
  const tbDr = async () => (await cc.apiTrialBalance(app, { from: cc.FY_FROM, to: cc.FY_TO, group: ids[cc.DEPT], centre: ids['Accounts'] })).Data!.TotalPeriodDr;
  try {
    await test.step('Precondition: a saved voucher with an allocation', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      b = { acc: await accTotal(), tb: await tbDr() };
      vno = (await cc.payment(app, cc.LEDGER_MANUAL, 1075, [{ group: cc.DEPT, rows: [{ centre: 'Accounts', amount: 1075 }] }])).voucherLinkid;
      const d = (await cc.apiDetail(app, { from: cc.FY_FROM, to: cc.FY_TO, centre: ids['Accounts'] })).Data!;
      expect(d.Rows.some((r) => r.VoucherLinkid === vno), 'the voucher is in the Accounts report').toBe(true);
      expect(Math.round((await accTotal() - b.acc) * 100) / 100, 'Accounts +1,075').toBe(1075);
    });
    await test.step('1. Delete the voucher', async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, '1,075.00');
      const said = await cc.deleteOpenVoucher(app);
      halt(app);
      await app.note(`delete: ${said}`);
      expect(said, 'deleted').toMatch(/delete/i);
    });
    await test.step('2. Expected: its allocation is excluded from reports and balances', async () => {
      const d = (await cc.apiDetail(app, { from: cc.FY_FROM, to: cc.FY_TO, centre: ids['Accounts'] })).Data!;
      const a = { acc: await accTotal(), tb: await tbDr() };
      await app.note(`before ${JSON.stringify(b)}, after delete ${JSON.stringify(a)}`);
      expect(d.Rows.some((r) => r.VoucherLinkid === vno), 'not in the Accounts report').toBe(false);
      expect(Math.round(a.acc * 100) / 100, 'the Accounts total is back').toBe(Math.round(b.acc * 100) / 100);
      expect(Math.round(a.tb * 100) / 100, 'the Trial Balance is back').toBe(Math.round(b.tb * 100) / 100);
      const shown = await cc.reportCentre(app, 'Accounts');
      halt(app);
      await app.screenshot('TC_CCM_075');
      expect(shown, 'the screen does not list 1,075.00').not.toContain('1,075.00');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
