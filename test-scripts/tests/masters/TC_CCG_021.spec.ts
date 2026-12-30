// TC_CCG_021: An active group is offered for new allocations   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_21 (2. Status-wise Test Cases).
// Sheet: scenario "Create an Active Cost Centre Group."; steps "Create an Active Cost Centre Group."; expected "Group should be available for new allocations."; manual status: Pass.
// Rule (popup info text + CostCentreAllocationRules): an inactive group and the Cost Centres under it are not offered for new
// allocations; allocations already saved stay visible. "Offered" = the group button in the Cost Centre Allocation popup of a
// payment line (QA_CC_Salary_Expense).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: ledger QA_CC_Salary_Expense (Applicable = Yes) and the key-data groups; a fresh group QA_CCG_021_<time> (Active) with Cost Centre QA_CC_021_<time>.
// Destructive: creates a group and a centre (fresh names) and deletes them at the end; the payment is left unsaved.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Active group → create QA_CCG_021_<time> Active + Cost Centre under it → payment QA_CC_Salary_Expense 1,000 → Enter → the popup offers QA_CCG_021_<time> → switched on, its tab offers QA_CC_021_<time>",
  { tag: ['@TC_CCG_021', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_021', createsData: true });
  test.setTimeout(12 * 60_000);
  const g = os.freshName('QA_CCG_021');
  const c = os.freshName('QA_CC_021');
  try {
    await test.step('1. Create an Active group with a Cost Centre', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      const out = await cc.createGroup(app, { name: g, status: 'Active' });
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `group saved (${out.text})`).toBe(true);
      await cc.ensureCentre(app, c, g);
    });
    await test.step('2. Expected: the group is available for new allocations', async () => {
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, 1000);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
      const t = await cc.allocToggles(app);
      await cc.allocGroupOn(app, g);
      await cc.allocTab(app, g);
      const opts = (await cc.allocRows(app))[0]?.centreOptions ?? [];
      halt(app);
      await app.screenshot('TC_CCG_021');
      await app.note(`groups offered: ${Object.keys(t).join(' | ')}; centres of ${g}: ${opts.join(' | ')}`);
      expect(Object.keys(t), 'the active group is offered').toContain(g);
      expect(opts, 'its Cost Centre is offered').toContain(c);
      await cc.allocEsc(app);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'centre', c);
      await cc.deleteRecord(app, 'group', g);
      await os.home(app);
    });
  }
});
