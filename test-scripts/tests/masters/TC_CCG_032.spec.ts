// TC_CCG_032: Enter on the Save button saves the group   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_32 (Keyboard Shortcut Test Cases).
// Sheet: scenario "Press Enter on Save."; steps "Press Enter on Save."; expected "Form should behave according to the defined keyboard interaction."; manual status: Pass.
// Defined keyboard interaction: Enter on a focused button presses it, so Enter on Save saves (as F10).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh group QA_CCG_032_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Enter on Save → F2 → valid name → focus the Save button → Enter → saved, popup closes",
  { tag: ['@TC_CCG_032', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_032', createsData: true });
  const name = os.freshName('QA_CCG_032');
  try {
    await test.step('1. Enter a name, focus Save and press Enter', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name });
      await app.page.locator(`${cc.MODAL} #btn-Save`).focus();
      const out = await cc.savePopup(app, 'Enter');
      halt(app);
      await app.note(`Enter on Save: ${out.text}`);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `saved (${out.text})`).toBe(true);
      expect(out.closed, 'the popup closes').toBe(true);
    });
    await test.step('2. Expected: the group is saved once', async () => {
      expect((await cc.apiGroups(app)).filter((g) => g.GroupName === name).length, 'saved once').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
