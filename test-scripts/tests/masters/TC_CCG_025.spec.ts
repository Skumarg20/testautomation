// TC_CCG_025: A group changed from Inactive back to Active is offered again   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_25 (2. Status-wise Test Cases).
// Sheet: scenario "Change an Inactive group to Active."; steps "Change an Inactive group to Active."; expected "Group should become available for new allocations again."; manual status: Pass.
// Rule (popup info text + CostCentreAllocationRules): an inactive group and the Cost Centres under it are not offered for new
// allocations; allocations already saved stay visible. "Offered" = the group button in the Cost Centre Allocation popup of a
// payment line (QA_CC_Salary_Expense).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: ledger QA_CC_Salary_Expense (Applicable = Yes) and the key-data groups; a fresh group QA_CCG_025_<time> with Cost Centre QA_CC_025_<time>.
// Destructive: creates a group and a centre (fresh names) and deletes them at the end; payments are left unsaved.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Inactive to Active → QA_CCG_025_<time> with a centre set Inactive: not offered → edit → Status Active → Update → offered again in the popup",
  { tag: ['@TC_CCG_025', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_025', createsData: true });
  test.setTimeout(12 * 60_000);
  const g = os.freshName('QA_CCG_025');
  const c = os.freshName('QA_CC_025');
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
    await test.step('Precondition: an Inactive group (with a centre), not offered', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.ensureGroup(app, g);
      await cc.ensureCentre(app, c, g);
      await cc.editRecord(app, 'group', g, { status: 'Inactive' });
      halt(app);
      expect(Object.keys(await offered()), 'not offered while Inactive').not.toContain(g);
    });
    await test.step('1. Change it to Active', async () => {
      const out = await cc.editRecord(app, 'group', g, { status: 'Active' });
      halt(app);
      await app.note(`update: ${out.text}`);
      expect((await cc.groupByName(app, g))?.Status, 'saved Active').toBe(1);
    });
    await test.step('2. Expected: available for new allocations again', async () => {
      const t = await offered();
      await app.screenshot('TC_CCG_025');
      expect(Object.keys(t), 'offered again').toContain(g);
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
