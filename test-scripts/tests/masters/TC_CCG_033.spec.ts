// TC_CCG_033: A group with 'Primary (no parent)' is created at the root   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_33 (3. Hierarchy and Validation Test Cases).
// Sheet: scenario "Create a group with Primary (no parent)."; steps "Create a group with Primary (no parent)."; expected "Group should be created at the root level."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh group QA_CCG_033_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Root group → F2 → name, Under Group 'Primary (no parent)' → F10 → saved with no parent (API), listed without a parent",
  { tag: ['@TC_CCG_033', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_033', createsData: true });
  const name = os.freshName('QA_CCG_033');
  try {
    await test.step('1. Create a group with Primary (no parent)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name, under: 'Primary (no parent)' });
      const out = await cc.savePopup(app);
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `saved (${out.text})`).toBe(true);
    });
    await test.step('2. Expected: the group is at the root level', async () => {
      const g = await cc.groupByName(app, name);
      halt(app);
      expect(g?.UnderCostCentreGroupLinkID || 0, 'no parent').toBe(0);
      expect(g?.cus_UnderGroupName || '', 'no parent name').toBe('');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
