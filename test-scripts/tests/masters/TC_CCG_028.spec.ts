// TC_CCG_028: F10 key saves the group   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_28 (Keyboard Shortcut Test Cases).
// Sheet: scenario "Press F10"; steps "Press F10"; expected "Group should be saved."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh group QA_CCG_028_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Press F10 → F2 → valid name → F10 key → saved, popup closes, group listed",
  { tag: ['@TC_CCG_028', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_028', createsData: true });
  const name = os.freshName('QA_CCG_028');
  try {
    await test.step('1. Enter a name and press F10', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name });
      const out = await cc.savePopup(app, 'F10');
      halt(app);
      await app.note(`F10: ${out.text}`);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `saved (${out.text})`).toBe(true);
      expect(out.closed, 'the popup closes').toBe(true);
    });
    await test.step('2. Expected: the group is saved', async () => {
      expect(await cc.groupByName(app, name), 'saved').toBeTruthy();
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
