// TC_CCG_035: Parent - child - grandchild hierarchy is kept   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_35 (3. Hierarchy and Validation Test Cases).
// Sheet: scenario "Create a subgroup and verify its hierarchy."; steps "Create a subgroup and verify its hierarchy."; expected "Parent-child relationship should be maintained."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: fresh groups QA_CCG_P35_<time> > _C > _G.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Hierarchy → QA_CCG_P35_<time> → _C under it → _G under _C → each saved under its parent; the list shows them in tree order; the Modify popup shows the parent",
  { tag: ['@TC_CCG_035', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_035', createsData: true });
  const p = os.freshName('QA_CCG_P35');
  const c = `${p}_C`;
  const g = `${p}_G`;
  try {
    await test.step('1. Create a parent, a subgroup and a sub-subgroup', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, p);
      await cc.ensureGroup(app, c, p);
      await cc.ensureGroup(app, g, c);
    });
    await test.step('2. Expected: the parent-child relationship is maintained', async () => {
      const api = await cc.apiGroups(app);
      const id = (n: string) => api.find((x) => x.GroupName === n)?.linkid;
      expect(api.find((x) => x.GroupName === c)?.UnderCostCentreGroupLinkID, `${c} under ${p}`).toBe(id(p));
      expect(api.find((x) => x.GroupName === g)?.UnderCostCentreGroupLinkID, `${g} under ${c}`).toBe(id(c));
      await cc.openList(app, 'group');
      await cc.search(app, p);
      const rows = await cc.listRows(app);
      const names = rows.map((r) => r.name);
      const at = names.indexOf(p);
      await app.note(`list: ${rows.map((r) => r.tree).join(' | ')}`);
      expect(at, 'the parent is listed').toBeGreaterThanOrEqual(0);
      expect(names.slice(at, at + 3), 'tree order in the list').toEqual([p, c, g]);
      await cc.openEdit(app, 'group', g);
      const under = await cc.selected(app, cc.UNDER);
      halt(app);
      await app.screenshot('TC_CCG_035');
      expect(under, `the Modify popup of ${g} shows its parent`).toBe(c);
      await cc.closePopup(app);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', g);
      await cc.deleteRecord(app, 'group', c);
      await cc.deleteRecord(app, 'group', p);
      await os.home(app);
    });
  }
});
