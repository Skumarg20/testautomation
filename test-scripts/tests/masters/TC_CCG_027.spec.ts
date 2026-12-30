// TC_CCG_027: Saved allocations under an inactive parent group stay visible   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_27 (2. Status-wise Test Cases).
// Sheet: scenario "Verify already saved allocations under an Inactive parent group."; steps "Verify already saved allocations under an Inactive parent group."; expected "Existing allocations should remain visible."; manual status: Pass.
// Rule (popup info text + CostCentreAllocationRules): an inactive group and the Cost Centres under it are not offered for new
// allocations; allocations already saved stay visible. "Offered" = the group button in the Cost Centre Allocation popup of a
// payment line (QA_CC_Salary_Expense).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: ledger QA_CC_Salary_Expense (Applicable = Yes) and the key-data groups; group QA_CCG_Inactive_Parent with Cost Centres QA_CC_Inactive_P1 / QA_CC_Inactive_P2 (fixed names, reused; Active for the voucher, then Inactive); one payment of 1,027.
// Destructive: saves one payment of 1,027 (kept); leaves QA_CCG_Inactive_Parent Inactive (used, cannot be deleted).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Allocations under an Inactive parent → QA_CCG_Inactive_Parent (Active) → payment 1,027: P1 527, P2 500 → F10 → group Inactive → Cost Centre-wise report of QA_CC_Inactive_P1 lists the voucher with 527.00; the voucher keeps both rows",
  { tag: ['@TC_CCG_027', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_027', createsData: true });
  test.setTimeout(12 * 60_000);
  const g = 'QA_CCG_Inactive_Parent';
  const cs = ['QA_CC_Inactive_P1', 'QA_CC_Inactive_P2'];
  let vno = 0;
  const cid: number[] = [];
  try {
    await test.step('Precondition: a saved allocation under the parent group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.ensureGroup(app, g);
      for (const c of cs) cid.push(await cc.ensureCentre(app, c, g));
      vno = (await cc.payment(app, cc.LEDGER_MANUAL, 1027, [{ group: g, rows: [{ centre: cs[0], amount: 527 }, { centre: cs[1], amount: 500 }] }])).voucherLinkid;
    });
    await test.step('1. Make the parent group Inactive', async () => {
      await cc.editRecord(app, 'group', g, { status: 'Inactive' });
      halt(app);
      expect((await cc.groupByName(app, g))?.Status, 'saved Inactive').toBe(0);
    });
    await test.step('2. Expected: the existing allocations remain visible', async () => {
      const items = await cc.apiVoucherAllocation(app, vno);
      expect(items.map((i) => [i.costCentreLinkid, i.amount]).sort(), 'the voucher keeps both rows').toEqual([[cid[0], 527], [cid[1], 500]].sort());
      const d = (await cc.apiDetail(app, { from: cc.FY_FROM, to: cc.FY_TO, centre: cid[0] })).Data!;
      const mine = d.Rows.find((r) => r.VoucherLinkid === vno);
      expect(mine?.Amount, 'in the report data').toBe(527);
      const shown = await cc.reportCentre(app, cs[0]);
      halt(app);
      await app.screenshot('TC_CCG_027');
      await app.note(`screen: ${shown.slice(0, 400)}`);
      expect(shown, `the report lists voucher ${mine?.VoucherNo}`).toContain(String(mine?.VoucherNo));
      expect(shown, '527.00 is shown').toContain('527.00');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
