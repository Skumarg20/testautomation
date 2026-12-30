// TC_CCG_038: Group details are kept after saving and reopening   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_38 (3. Hierarchy and Validation Test Cases).
// Sheet: scenario "Verify group details after saving and reopening."; steps "Verify group details after saving and reopening."; expected "Saved Group Name, Under Group, Description and Status should be retained."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: group QA_CC_Department; a fresh group QA_CCG_038_<time> under it.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Save and reopen → F2 → QA_CCG_038_<time>, Under QA_CC_Department, Description, Inactive → F10 → edit icon → the Modify popup shows the same four values",
  { tag: ['@TC_CCG_038', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_038', createsData: true });
  const name = os.freshName('QA_CCG_038');
  try {
    await test.step('1. Save a group with all details', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, cc.DEPT);
      const out = await cc.createGroup(app, { name, under: cc.DEPT, desc: 'reopen check', status: 'Inactive' });
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `saved (${out.text})`).toBe(true);
    });
    await test.step('2. Reopen it (edit icon)', async () => {
      await cc.openEdit(app, 'group', name);
    });
    await test.step('3. Expected: Group Name, Under Group, Description and Status are retained', async () => {
      const v = { name: await cc.value(app, cc.NAME), under: await cc.selected(app, cc.UNDER), desc: await cc.value(app, cc.DESC), status: await cc.selected(app, cc.STATUS) };
      halt(app);
      await app.screenshot('TC_CCG_038');
      expect(v).toEqual({ name, under: cc.DEPT, desc: 'reopen check', status: 'Inactive' });
      await cc.closePopup(app);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
