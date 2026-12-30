// TC_CCG_022: An inactive group is not offered for new allocations   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_22 (2. Status-wise Test Cases).
// Sheet: scenario "Create an Inactive Cost Centre Group."; steps "Create an Inactive Cost Centre Group."; expected "Group should not be offered for new allocations."; manual status: Pass.
// Rule (popup info text + CostCentreAllocationRules): an inactive group and the Cost Centres under it are not offered for new
// allocations; allocations already saved stay visible. "Offered" = the group button in the Cost Centre Allocation popup of a
// payment line (QA_CC_Salary_Expense).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: ledger QA_CC_Salary_Expense (Applicable = Yes) and the key-data groups; a fresh group QA_CCG_022_<time> (Inactive).
// Destructive: creates a group (fresh name) and deletes it at the end; the payment is left unsaved.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Inactive group → create QA_CCG_022_<time> Inactive → payment QA_CC_Salary_Expense 1,000 → Enter → the popup does not offer QA_CCG_022_<time> (QA_CC_Department is offered)",
  { tag: ['@TC_CCG_022', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_022', createsData: true });
  test.setTimeout(12 * 60_000);
  const g = os.freshName('QA_CCG_022');
  const offered = async (): Promise<Record<string, boolean>> => {
    await cc.newPayment(app);
    const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, 1000);
    halt(app);
    expect(opened, 'the allocation popup opens').toBe(true);
    const t = await cc.allocToggles(app);
    await cc.allocEsc(app);
    await os.home(app);
    return t;
  };
  try {
    await test.step('1. Create an Inactive group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      const out = await cc.createGroup(app, { name: g, status: 'Inactive' });
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `group saved (${out.text})`).toBe(true);
    });
    await test.step('2. Expected: the group is not offered for new allocations', async () => {
      const t = await offered();
      await app.note(`groups offered: ${Object.keys(t).join(' | ')}`);
      expect(Object.keys(t), 'an active group is offered').toContain(cc.DEPT);
      expect(Object.keys(t), 'the inactive group is not').not.toContain(g);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', g);
      await os.home(app);
    });
  }
});
