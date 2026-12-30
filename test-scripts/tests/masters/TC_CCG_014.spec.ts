// TC_CCG_014: Status offers Active and Inactive   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_14 (1. Create Cost Centre Group popup).
// Sheet: scenario "Verify Status dropdown."; steps "Verify Status dropdown."; expected "Active and Inactive options should be available."; manual status: Pass.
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

test("Status drop-down → F2 → Status options are Active and Inactive (Active by default)",
  { tag: ['@TC_CCG_014', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_014', createsData: false });
  try {
    await test.step('1. Open Create Cost Centre Group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
    });
    await test.step('2. Expected: Active and Inactive are available', async () => {
      const opts = await cc.options(app, cc.STATUS);
      const s = await cc.selected(app, cc.STATUS);
      halt(app);
      await app.screenshot('TC_CCG_014');
      expect(opts, 'Status options').toEqual(['Active', 'Inactive']);
      expect(s, 'default').toBe('Active');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
