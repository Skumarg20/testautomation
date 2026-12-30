// TC_CCM_007: Create a Cost Centre Group   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_007 (2. Cost Centre Group Master).
// Sheet: scenario "Create a Cost Centre Group"; steps "Open Cost Centre Group Master, enter a valid group name, and save."; expected "The group is created successfully."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh Cost Centre Group QA_CCG_<case>_<ddHHmmss> made by the case.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Create a Cost Centre Group → Cost Centre Group List → F2 → Group Name QA_CCG_007_<time> → F10 → \"Record saved\" toast, popup closes → the group is listed Active and saved (API)",
  { tag: ['@TC_CCM_007', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_007', createsData: true });
  const name = os.freshName('QA_CCG_007');
  try {
    await test.step('1. Open the Cost Centre Group Master (Cost Centre Group List)', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
    });
    await test.step('2. Enter a valid group name and save (F10)', async () => {
      await cc.fillPopup(app, { name });
      const out = await cc.savePopup(app);
      halt(app);
      await app.note(`save: ${out.text}`);
      expect(out.notes.some((n) => n.kind === 'success' && /saved successfully/i.test(n.text)), `a success toast (${out.text})`).toBe(true);
      expect(out.closed, 'the popup closes after the save').toBe(true);
    });
    await test.step('3. Expected: the group is created (listed Active; saved as a top-level group)', async () => {
      await cc.search(app, name);
      const r = await cc.listRow(app, name);
      const g = await cc.groupByName(app, name);
      halt(app);
      await app.screenshot('TC_CCM_007');
      expect(r, 'the group is listed').toBeTruthy();
      expect(r?.cus_StatusText, 'listed Active').toBe('Active');
      expect(g, 'the group is saved').toBeTruthy();
      expect(g?.Status, 'Status Active (1)').toBe(1);
      expect(g?.UnderCostCentreGroupLinkID || 0, 'Under Group: Primary (no parent)').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
