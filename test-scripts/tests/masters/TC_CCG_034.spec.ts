// TC_CCG_034: Several groups under one parent are all shown under it   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_34 (3. Hierarchy and Validation Test Cases).
// Sheet: scenario "Create multiple groups under the same parent."; steps "Create multiple groups under the same parent."; expected "All groups should be displayed under the correct parent."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: fresh groups QA_CCG_P34_<time> with children QA_CCG_P34_<time>_A and _B.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Several children → parent QA_CCG_P34_<time> → children _A and _B under it → both saved with that parent and listed right under it",
  { tag: ['@TC_CCG_034', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_034', createsData: true });
  const p = os.freshName('QA_CCG_P34');
  const kids = [`${p}_A`, `${p}_B`];
  let pid = 0;
  try {
    await test.step('1. Create the parent and two groups under it', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      pid = await cc.ensureGroup(app, p);
      for (const k of kids) {
        const out = await cc.createGroup(app, { name: k, under: p });
        halt(app);
        expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `${k} saved (${out.text})`).toBe(true);
      }
    });
    await test.step('2. Expected: all groups are displayed under the correct parent', async () => {
      const api = await cc.apiGroups(app);
      await cc.openList(app, 'group');
      await cc.search(app, p);
      const rows = await cc.listRows(app);
      const names = rows.map((r) => r.name);
      const at = names.indexOf(p);
      halt(app);
      await app.screenshot('TC_CCG_034');
      await app.note(`list: ${rows.map((r) => r.tree).join(' | ')}`);
      for (const k of kids) expect(api.find((g) => g.GroupName === k)?.UnderCostCentreGroupLinkID, `${k} is under ${p}`).toBe(pid);
      expect(at, 'the parent is listed').toBeGreaterThanOrEqual(0);
      expect(names.slice(at, at + 3), 'its children are listed right under it').toEqual([p, ...kids]);
      for (const k of kids) expect(rows[names.indexOf(k)].tree, `${k} is drawn as a sub-group (└)`).toMatch(/^\u2514/);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      for (const k of kids) await cc.deleteRecord(app, 'group', k);
      await cc.deleteRecord(app, 'group', p);
      await os.home(app);
    });
  }
});
