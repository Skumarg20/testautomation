// TC_CCG_026: An inactive group with Cost Centres: neither it nor its centres are offered   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_26 (2. Status-wise Test Cases).
// Sheet: scenario "Create an Inactive parent group with child Cost Centres."; steps "Create an Inactive parent group with child Cost Centres."; expected "Parent group and its Cost Centres should not be offered for new allocations."; manual status: Pass.
// A Cost Centre can only be created under an active group (CCM_022 / TC_16), so the group is made with its centres first and
// then set Inactive.
// Rule (popup info text + CostCentreAllocationRules): an inactive group and the Cost Centres under it are not offered for new
// allocations; allocations already saved stay visible. "Offered" = the group button in the Cost Centre Allocation popup of a
// payment line (QA_CC_Salary_Expense).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: ledger QA_CC_Salary_Expense (Applicable = Yes) and the key-data groups; a fresh group QA_CCG_026_<time> with Cost Centres QA_CC_026A_<time> and QA_CC_026B_<time>, then Inactive.
// Destructive: creates a group and two centres (fresh names) and deletes them at the end; the payment is left unsaved.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Inactive parent with centres → QA_CCG_026_<time> with two centres → Status Inactive → payment popup: the group is not offered and no group tab offers its centres",
  { tag: ['@TC_CCG_026', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_026', createsData: true });
  test.setTimeout(12 * 60_000);
  const g = os.freshName('QA_CCG_026');
  const cs = [os.freshName('QA_CC_026A'), os.freshName('QA_CC_026B')];
  try {
    await test.step('1. A group with child Cost Centres, made Inactive', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.ensureGroup(app, g);
      for (const c of cs) await cc.ensureCentre(app, c, g);
      await cc.editRecord(app, 'group', g, { status: 'Inactive' });
      halt(app);
      expect((await cc.groupByName(app, g))?.Status, 'saved Inactive').toBe(0);
    });
    await test.step('2. Expected: neither the group nor its centres are offered', async () => {
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, 1000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      const t = await cc.allocToggles(app);
      const seen: string[] = [];
      for (const name of Object.keys(t)) {
        await cc.allocGroupOn(app, name);
        await cc.allocTab(app, name);
        seen.push(...((await cc.allocRows(app))[0]?.centreOptions ?? []));
      }
      halt(app);
      await app.screenshot('TC_CCG_026');
      await app.note(`groups offered: ${Object.keys(t).join(' | ')}; centres offered: ${seen.join(' | ')}`);
      expect(Object.keys(t), 'the inactive group is not offered').not.toContain(g);
      for (const c of cs) expect(seen, `${c} is not offered`).not.toContain(c);
      await cc.allocEsc(app);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      for (const c of cs) await cc.deleteRecord(app, 'centre', c);
      await cc.deleteRecord(app, 'group', g);
      await os.home(app);
    });
  }
});
