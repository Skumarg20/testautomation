// TC_CCG_037: A parent group with child groups cannot be deleted   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_37 (3. Hierarchy and Validation Test Cases).
// Sheet: scenario "Delete a parent group that contains child groups."; steps "Delete a parent group that contains child groups."; expected "System should prevent deletion or show an appropriate warning."; manual status: Pass.
// Message in the code: 'This Cost Centre Group has sub-groups and cannot be deleted.'
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: fresh groups QA_CCG_P37_<time> > _C.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Delete a parent with children → QA_CCG_P37_<time> with subgroup _C → delete icon → Yes → refused with 'has sub-groups and cannot be deleted' → the parent is still there",
  { tag: ['@TC_CCG_037', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_037', createsData: true });
  const p = os.freshName('QA_CCG_P37');
  const c = `${p}_C`;
  try {
    await test.step('1. A parent with a child group', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, p);
      await cc.ensureGroup(app, c, p);
    });
    await test.step('2. Delete the parent', async () => {
      const said = await cc.deleteRecord(app, 'group', p);
      halt(app);
      await app.screenshot('TC_CCG_037');
      await app.note(`delete: ${said}`);
      expect(said, 'Expected: deletion prevented with the warning').toContain(cc.MSG.groupHasChildren);
    });
    await test.step('3. Expected: the parent group still exists', async () => {
      expect(await cc.groupByName(app, p), 'the parent is not deleted').toBeTruthy();
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', c);
      await cc.deleteRecord(app, 'group', p);
      await os.home(app);
    });
  }
});
