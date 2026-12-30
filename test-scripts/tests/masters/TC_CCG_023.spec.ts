// TC_CCG_023: A group changed from Active to Inactive is no longer offered   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_23 (2. Status-wise Test Cases).
// Sheet: scenario "Change an existing Active group to Inactive."; steps "Change an existing Active group to Inactive."; expected "Group should become unavailable for new allocations."; manual status: Pass.
// Rule (popup info text + CostCentreAllocationRules): an inactive group and the Cost Centres under it are not offered for new
// allocations; allocations already saved stay visible. "Offered" = the group button in the Cost Centre Allocation popup of a
// payment line (QA_CC_Salary_Expense).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: ledger QA_CC_Salary_Expense (Applicable = Yes) and the key-data groups; a fresh group QA_CCG_023_<time> with Cost Centre QA_CC_023_<time>.
// Destructive: creates a group and a centre (fresh names) and deletes them at the end; payments are left unsaved.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Active to Inactive → QA_CCG_023_<time> Active with a centre: offered in the popup → edit → Status Inactive → Update → the popup no longer offers it",
  { tag: ['@TC_CCG_023', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_023', createsData: true });
  test.setTimeout(12 * 60_000);
  const g = os.freshName('QA_CCG_023');
  const c = os.freshName('QA_CC_023');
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
    await test.step('Precondition: an Active group with a centre, offered', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.ensureGroup(app, g);
      await cc.ensureCentre(app, c, g);
      expect(Object.keys(await offered()), 'offered while Active').toContain(g);
    });
    await test.step('1. Change it to Inactive', async () => {
      const out = await cc.editRecord(app, 'group', g, { status: 'Inactive' });
      halt(app);
      await app.note(`update: ${out.text}`);
      expect((await cc.groupByName(app, g))?.Status, 'saved Inactive').toBe(0);
    });
    await test.step('2. Expected: it is unavailable for new allocations', async () => {
      const t = await offered();
      await app.screenshot('TC_CCG_023');
      await app.note(`groups offered: ${Object.keys(t).join(' | ')}`);
      expect(Object.keys(t), 'not offered after Inactive').not.toContain(g);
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
