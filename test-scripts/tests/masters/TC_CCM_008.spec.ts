// TC_CCM_008: Create Department, Zone and Product Division groups: each saved and listed separately   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_008 (2. Cost Centre Group Master).
// Sheet: scenario "Create multiple groups"; steps "Create Department, Zone, and Product Division groups."; expected "All groups are saved and displayed separately."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: fresh groups QA_Department_<time>, QA_Zone_<time>, QA_Product_Division_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Create multiple groups → create QA_Department_, QA_Zone_ and QA_Product_Division_<time> → each saved → the list shows three separate rows, each its own top-level group",
  { tag: ['@TC_CCM_008', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_008', createsData: true });
  const t = os.freshName('').slice(1);
  const names = [`QA_Department_${t}`, `QA_Zone_${t}`, `QA_Product_Division_${t}`];
  try {
    await test.step('1. Create Department, Zone and Product Division groups', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      for (const n of names) {
        const out = await cc.createGroup(app, { name: n });
        halt(app);
        await app.note(`${n}: ${out.text}`);
        expect(out.notes.some((x) => /saved successfully/i.test(x.text)), `${n} is saved (${out.text})`).toBe(true);
      }
    });
    await test.step('2. Expected: all groups are saved and displayed separately', async () => {
      await cc.openList(app, 'group');
      const rows = await cc.listRows(app);
      const api = await cc.apiGroups(app);
      halt(app);
      await app.screenshot('TC_CCM_008');
      for (const n of names) {
        expect(rows.filter((r) => r.name === n).length, `${n} is listed once`).toBe(1);
        expect(api.filter((g) => g.GroupName === n).length, `${n} is saved once`).toBe(1);
      }
      const lids = names.map((n) => api.find((g) => g.GroupName === n)?.linkid);
      expect(new Set(lids).size, 'three separate groups (three linkids)').toBe(3);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      for (const n of names) await cc.deleteRecord(app, 'group', n);
      await os.home(app);
    });
  }
});
