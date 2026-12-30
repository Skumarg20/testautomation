// TC_CCM_009: Cost Centre Group without a name is refused with 'Cost Centre Group name is required!'   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_009 (2. Cost Centre Group Master).
// Sheet: scenario "Validate mandatory group name"; steps "Attempt to save without entering a group name."; expected "The system displays a validation message (Cost Centre Group name is required!) and prevents saving."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none.
// Destructive: none (nothing is saved).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Mandatory group name → F2 → Group Name empty → F10 → 'Cost Centre Group name is required!' → the popup stays open and no group is added",
  { tag: ['@TC_CCM_009', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_009', createsData: false });
  let before = 0;
  try {
    await test.step('1. Open Create Cost Centre Group with the name empty', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      before = (await cc.apiGroups(app)).length;
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
      await app.assertValue(cc.NAME, '', { note: 'Group Name is empty' });
    });
    await test.step('2. Attempt to save (F10)', async () => {
      const out = await cc.savePopup(app);
      halt(app);
      await app.screenshot('TC_CCM_009');
      await app.note(`save: ${out.text}`);
      expect(out.notes.map((n) => n.text), 'Expected message: Cost Centre Group name is required!').toContain(cc.MSG.groupRequired);
      expect(out.closed, 'the popup stays open (saving prevented)').toBe(false);
    });
    await test.step('3. Expected: nothing is saved', async () => {
      expect((await cc.apiGroups(app)).length, 'no group was added').toBe(before);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
