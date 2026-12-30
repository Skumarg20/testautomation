// TC_CCG_011: A subgroup is saved under the selected parent   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_11 (1. Create Cost Centre Group popup).
// Sheet: scenario "Create a subgroup under an existing group."; steps "Create a subgroup under an existing group."; expected "Group should be saved under the selected parent."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: group QA_CC_Department; a fresh subgroup QA_CCG_Sub_011_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Subgroup → F2 → QA_CCG_Sub_011_<time>, Under Group QA_CC_Department → F10 → saved with QA_CC_Department as its parent (API) and listed",
  { tag: ['@TC_CCG_011', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_011', createsData: true });
  const name = os.freshName('QA_CCG_Sub_011');
  let parent = 0;
  try {
    await test.step('1. Create a subgroup under QA_CC_Department', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      parent = await cc.ensureGroup(app, cc.DEPT);
      const out = await cc.createGroup(app, { name, under: cc.DEPT });
      halt(app);
      await app.note(`save: ${out.text}`);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `saved (${out.text})`).toBe(true);
    });
    await test.step('2. Expected: the group is saved under the selected parent', async () => {
      const g = await cc.groupByName(app, name);
      await cc.openList(app, 'group');
      await cc.search(app, name);
      const r = await cc.listRow(app, name);
      halt(app);
      await app.screenshot('TC_CCG_011');
      expect(g?.UnderCostCentreGroupLinkID, 'parent = QA_CC_Department').toBe(parent);
      expect(r, 'the subgroup is listed').toBeTruthy();
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
