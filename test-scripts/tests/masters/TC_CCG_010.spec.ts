// TC_CCG_010: The selected parent group is displayed in Under Group   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_10 (1. Create Cost Centre Group popup).
// Sheet: scenario "Select an existing parent group."; steps "Select an existing parent group."; expected "Selected parent group should be displayed."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: group QA_CC_Department.
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Select a parent → F2 → Under Group = QA_CC_Department → Under Group shows QA_CC_Department",
  { tag: ['@TC_CCG_010', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_010', createsData: false });
  try {
    await test.step('1. Open Create Cost Centre Group and select the parent QA_CC_Department', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, cc.DEPT);
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { under: cc.DEPT });
    });
    await test.step('2. Expected: the selected parent group is displayed', async () => {
      const s = await cc.selected(app, cc.UNDER);
      halt(app);
      await app.screenshot('TC_CCG_010');
      expect(s, 'Under Group shows the parent').toBe(cc.DEPT);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
