// TC_CCG_001: Create Cost Centre Group popup opens with all fields and buttons   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_01 (1. Create Cost Centre Group popup).
// Sheet: scenario "Open Create Cost Centre Group popup."; steps "Open Create Cost Centre Group popup."; expected "Popup should open successfully with all fields and buttons."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none.
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Open the Create Cost Centre Group popup → Cost Centre Group List → F2 → title, Group Name, Under Group, Description, Status, Save / Clear / Close and the X are shown",
  { tag: ['@TC_CCG_001', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_001', createsData: false });
  try {
    await test.step('1. Open Create Cost Centre Group (F2)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
    });
    await test.step('2. Expected: the popup is open with all fields and buttons', async () => {
      const t = await cc.windowsText(app);
      halt(app);
      await app.screenshot('TC_CCG_001');
      expect(t, 'title').toContain('Create Cost Centre Group');
      for (const [what, sel] of [['Group Name', cc.NAME], ['Under Group', cc.UNDER], ['Description', cc.DESC], ['Status', cc.STATUS],
        ['F10 Save', `${cc.MODAL} #btn-Save`], ['F9 Clear', `${cc.MODAL} #btn-Clear`], ['Esc Close', `${cc.MODAL} #btn-Close`], ['X', `${cc.MODAL} #btn-x`]]) {
        expect(await cc.visible(app, sel), `${what} is shown`).toBe(true);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
