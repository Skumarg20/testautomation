// TC_CCG_008: Under Group defaults to 'Primary (no parent)'   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_08 (1. Create Cost Centre Group popup).
// Sheet: scenario "Verify Under Group dropdown."; steps "Verify Under Group dropdown."; expected "Primary (no parent) should be selected by default."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none.
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Under Group default → F2 → Under Group shows 'Primary (no parent)'",
  { tag: ['@TC_CCG_008', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_008', createsData: false });
  try {
    await test.step('1. Open Create Cost Centre Group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
    });
    await test.step("2. Expected: 'Primary (no parent)' is selected", async () => {
      const s = await cc.selected(app, cc.UNDER);
      halt(app);
      await app.screenshot('TC_CCG_008');
      expect(s, 'Under Group default').toBe('Primary (no parent)');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
