// TC_CCM_010: A second Cost Centre Group with the same name is refused with 'Cost Centre Group already exists!'   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_010 (2. Cost Centre Group Master).
// Sheet: scenario "Validate duplicate group name"; steps "Create a group and attempt to create another with the same name."; expected "Duplicate handling follows the defined business rules; unintended duplicates are prevented.(Cost Centre Group already exists!)"; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh Cost Centre Group QA_CCG_<case>_<ddHHmmss> made by the case.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Duplicate group name → create QA_CCG_010_<time> → F2 again, same name → F10 → 'Cost Centre Group already exists!' → still one group of that name",
  { tag: ['@TC_CCM_010', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_010', createsData: true });
  const name = os.freshName('QA_CCG_010');
  try {
    await test.step('1. Create a group', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      const out = await cc.createGroup(app, { name });
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `the first group is saved (${out.text})`).toBe(true);
    });
    await test.step('2. Attempt to create another with the same name', async () => {
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name });
      const out = await cc.savePopup(app);
      halt(app);
      await app.screenshot('TC_CCM_010');
      await app.note(`second save: ${out.text}`);
      expect(out.notes.map((n) => n.text), 'Expected message: Cost Centre Group already exists!').toContain(cc.MSG.groupExists);
      if (!out.closed) await cc.closePopup(app);
    });
    await test.step('3. Expected: the duplicate is prevented (one group of that name)', async () => {
      expect((await cc.apiGroups(app)).filter((g) => g.GroupName === name).length, 'one group of that name').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
